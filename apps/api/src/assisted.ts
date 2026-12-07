import { Body, Controller, ForbiddenException, Get, Param, ParseUUIDPipe, Post, Query, Req, Res, UnauthorizedException, UnprocessableEntityException } from '@nestjs/common';
import { ArrayMaxSize, ArrayUnique, IsArray, IsBoolean, IsEmail, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Response } from 'express';
import { randomUUID } from 'node:crypto';
import { Database } from './database';
import { AuthRequest, hash, InternalOnly, MunicipalOnly, Privileged, Public, Require, safeEqual, SuperAdminOnly, token } from './security';
import { audit, checkedActor, PageQuery } from './business-common';
import { encrypt } from './crypto';
import { permits } from './catalog';
import { signAssisted, verifyAssisted } from './assisted-token';
const key='impersonation.policy';
class SupportPolicy {
 @IsBoolean() approved!:boolean;
 @IsString() @MinLength(10) @MaxLength(500) reference!:string;
 @IsInt() @Min(1) @Max(3650) retentionDays!:number;
 @IsArray() @ArrayUnique() @ArrayMaxSize(100) @IsUUID('4',{each:true}) operatorIds!:string[];
 @IsArray() @ArrayUnique() @ArrayMaxSize(1000) @IsUUID('4',{each:true}) targetIds!:string[];
}
class StartDto {
 @IsEmail() @MaxLength(254) email!:string;
 @IsString() @MinLength(10) @MaxLength(1000) reason!:string;
 @IsOptional() @IsString() @MaxLength(100) ticket?:string;
}
export function supportAllowed(value:unknown,actorId:string,targetId:string):boolean {
 const p=value as SupportPolicy;
 return !!(p?.approved===true&&typeof p.reference==='string'&&p.reference.trim().length>=10&&Number.isInteger(p.retentionDays)&&p.retentionDays>=1&&p.retentionDays<=3650&&Array.isArray(p.operatorIds)&&p.operatorIds.includes(actorId)&&Array.isArray(p.targetIds)&&p.targetIds.includes(targetId));
}
@Controller('admin/assisted-policy') @InternalOnly() @MunicipalOnly() @Privileged()
export class AssistedPolicyController {
 constructor(private db:Database){}
 @Require('settings.view') @Get() async get(){return (await this.db.setting.findUnique({where:{key},select:{value:true}}))?.value||{approved:false};}
 @Require('settings.edit') @Post() async save(@Req() req:AuthRequest,@Body() dto:SupportPolicy){
  return this.db.$transaction(async tx=>{
   await tx.$executeRaw`SELECT pg_advisory_xact_lock(731011)`;
   await tx.$queryRaw`SELECT id FROM settings WHERE key=${key} FOR UPDATE`;
   const actor=await checkedActor(tx,req.actor!);
   const value={...dto,reference:dto.reference.trim()};
   if(value.reference.length<10)throw new UnprocessableEntityException('Informe a referência da autorização formal.');
   const row=await tx.setting.upsert({where:{key},create:{key,value,updatedBy:actor.id},update:{value,updatedBy:actor.id}});
   await tx.impersonationSession.updateMany({where:{endedAt:null},data:{endedAt:new Date(),endReason:'POLICY_CHANGED'}});
   await audit(tx,actor,'settings.edit','Setting',row.id,req.requestId,'Política de suporte assistido');return value;
  });
 }
}
@Controller('superadmin/impersonations') @InternalOnly() @SuperAdminOnly() @MunicipalOnly()
export class AssistedController {
 constructor(private db:Database){}
 @Public() @Post('clear')
 async clear(@Req() req:AuthRequest,@Res({passthrough:true}) res:Response){
  if(req.get('origin')!==process.env.WEB_ORIGIN)throw new ForbiddenException('Origem inválida.');
  let claims;try{claims=verifyAssisted(req.cookies?.ciptea_assisted||'',true);}catch{}
  if(claims){
   const parent=await this.db.authSession.findUnique({where:{id:claims.sid}});
   const csrf=req.get('x-csrf-token');
   if(!parent||!csrf||!safeEqual(hash(csrf),parent.csrfHash))throw new ForbiddenException('Token CSRF inválido.');
   const c=claims;
   await this.db.$transaction(async tx=>{
    const row=await tx.impersonationSession.findFirst({where:{id:c.impersonation_id,actorId:c.actor_id,targetId:c.sub,parentSessionId:c.sid,tokenJtiHash:hash(c.jti)}});
    if(row){
     const endedAt=row.endedAt||new Date();
     await tx.impersonationSession.updateMany({where:{id:row.id,endedAt:null},data:{endedAt,endReason:'OPERATOR_ENDED'}});
     await tx.auditEvent.create({data:{actorId:row.actorId,effectiveUserId:row.targetId,impersonationId:row.id,action:'impersonation.end',result:'SUCCESS',correlationId:req.requestId,metadata:{durationSeconds:Math.max(0,Math.floor((endedAt.getTime()-row.startedAt.getTime())/1000))}}});
    }
   });
  }
  res.clearCookie('ciptea_assisted',{path:'/api/v1'});return {ended:true};
 }
 @Require('impersonation.history') @Privileged() @Get()
 history(@Query() q:PageQuery){return this.db.impersonationSession.findMany({orderBy:{startedAt:'desc'},skip:(q.page-1)*q.limit,take:q.limit,select:{id:true,actorId:true,targetId:true,startedAt:true,expiresAt:true,endedAt:true,endReason:true}});}
 @Require('impersonation.start') @Privileged() @Post()
 async start(@Req() req:AuthRequest,@Body() dto:StartDto,@Res({passthrough:true}) res:Response){
  if(req.cookies?.ciptea_assisted)throw new ForbiddenException('Encerre o acesso assistido anterior.');
  if(dto.reason.trim().length<10)throw new UnprocessableEntityException('Informe a finalidade do atendimento.');
  const result=await this.db.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM settings WHERE key=${key} FOR SHARE`;
   await tx.$queryRaw`SELECT id FROM users WHERE id=${req.actor!.id}::uuid FOR UPDATE`;
   const actor=await checkedActor(tx,req.actor!);
   const found=await tx.user.findUnique({where:{email:dto.email.trim().toLowerCase()},select:{id:true}});
   if(found)await tx.$queryRaw`SELECT id FROM users WHERE id=${found.id}::uuid FOR SHARE`;
   const target=await tx.user.findUnique({where:{email:dto.email.trim().toLowerCase()},include:{roles:{where:{revokedAt:null},include:{role:true}}}});
   const policy=(await tx.setting.findUnique({where:{key}}))?.value;
   if(!target||target.id===actor.id||!target.active||!target.emailVerifiedAt||target.context!=='CITIZEN'||(target.lockedUntil&&target.lockedUntil>new Date())||target.roles.some(r=>r.role.protected)||!supportAllowed(policy,actor.id,target.id))throw new ForbiddenException('Conta indisponível ou fora da autorização formal de suporte.');
   await tx.impersonationSession.updateMany({where:{actorId:actor.id,endedAt:null,expiresAt:{lte:new Date()}},data:{endedAt:new Date(),endReason:'EXPIRED'}});
   if(await tx.impersonationSession.count({where:{actorId:actor.id,endedAt:null}}))throw new ForbiddenException('Já existe acesso assistido ativo.');
   const id=randomUUID(),jti=token(),startedAt=new Date(),expiresAt=new Date(startedAt.getTime()+15*60000);
   const session=await tx.impersonationSession.create({data:{id,actorId:actor.id,targetId:target.id,parentSessionId:actor.sessionId,reason:encrypt(dto.reason.trim(),`assisted:${id}:reason`),ticketRef:dto.ticket?encrypt(dto.ticket,`assisted:${id}:ticket`):null,tokenJtiHash:hash(jti),startedAt,expiresAt}});
   await tx.notification.create({data:{userId:target.id,type:'ASSISTED_ACCESS',title:'Acesso assistido à sua conta',body:'O suporte autorizado iniciou uma consulta somente leitura à sua conta. Nenhuma senha ou documento foi compartilhado. Se não reconhece o atendimento, procure o Município.'}});
   await tx.auditEvent.create({data:{actorId:actor.id,effectiveUserId:target.id,impersonationId:id,action:'impersonation.start',result:'SUCCESS',correlationId:req.requestId}});
   return {id,expiresAt:session.expiresAt,raw:signAssisted({sub:target.id,actor_id:actor.id,impersonation_id:id,sid:actor.sessionId,jti,aud:'ciptea-assisted-web',exp:Math.floor(expiresAt.getTime()/1000)})};
  });
  res.set('Cache-Control','no-store');res.cookie('ciptea_assisted',result.raw,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/api/v1',expires:result.expiresAt});
  return {id:result.id,expiresAt:result.expiresAt};
 }
 @Require() @Get('current')
 async current(@Req() req:AuthRequest,@Res({passthrough:true}) res:Response){
  res.set('Cache-Control','no-store');
  const claims=verifyAssisted(req.cookies?.ciptea_assisted||'');
  const result=await this.db.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM settings WHERE key=${key} FOR SHARE`;
   const actor=await checkedActor(tx,req.actor!);
   await tx.$queryRaw`SELECT id FROM users WHERE id=${claims.sub}::uuid FOR SHARE`;
   await tx.$queryRaw`SELECT id FROM impersonation_sessions WHERE id=${claims.impersonation_id}::uuid FOR SHARE`;
   const session=await tx.impersonationSession.findUnique({where:{id:claims.impersonation_id},include:{target:{include:{roles:{where:{revokedAt:null},include:{role:{include:{permissions:{include:{permission:true}}}}}}}}}});
   const policy=(await tx.setting.findUnique({where:{key}}))?.value;
   if(!session||session.endedAt||session.expiresAt<=new Date()||session.actorId!==actor.id||session.parentSessionId!==actor.sessionId||claims.sid!==actor.sessionId||claims.actor_id!==actor.id||claims.sub!==session.targetId||hash(claims.jti)!==session.tokenJtiHash)throw new UnauthorizedException('Acesso assistido encerrado.');
   const target=session.target;
   if(!actor.mfa||!permits(actor.grants,'impersonation.start','MUNICIPAL')||!supportAllowed(policy,actor.id,target.id)||!target.active||target.context!=='CITIZEN'||!target.emailVerifiedAt||(target.lockedUntil&&target.lockedUntil>new Date())||target.roles.some(r=>r.role.protected)){
    await tx.impersonationSession.update({where:{id:session.id},data:{endedAt:new Date(),endReason:'AUTHORIZATION_CHANGED'}});return null;
   }
   const targetGrants=target.roles.filter(r=>r.role.active).flatMap(r=>r.role.permissions.map(p=>({code:p.permission.code,scope:p.scope}))).filter(g=>g.scope==='OWN');
   const applications=permits(targetGrants,'applications.list','OWN')?await tx.application.findMany({where:{requesterId:target.id},orderBy:{createdAt:'desc'},take:50,select:{id:true,protocol:true,status:true,createdAt:true,submittedAt:true}}):[];
   await tx.auditEvent.create({data:{actorId:actor.id,effectiveUserId:target.id,impersonationId:session.id,action:'impersonation.view',result:'SUCCESS',correlationId:req.requestId}});
   return {id:session.id,expiresAt:session.expiresAt,user:{name:target.name.slice(0,1)+'***',email:target.email.slice(0,1)+'***@***'},applications,readOnly:true};
  });
  if(!result)throw new ForbiddenException('Autorização de suporte encerrada.');return result;
 }
 @Require() @Post(':id/end')
 async end(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Res({passthrough:true}) res:Response){
  await this.db.$transaction(async tx=>{
   const actor=await checkedActor(tx,req.actor!);
   const row=await tx.impersonationSession.findFirst({where:{id,actorId:actor.id,parentSessionId:actor.sessionId}});
   if(!row)throw new ForbiddenException('Sessão fora do seu acesso.');
   const endedAt=row.endedAt||new Date();
   await tx.impersonationSession.updateMany({where:{id,endedAt:null},data:{endedAt,endReason:'OPERATOR_ENDED'}});
   await tx.auditEvent.create({data:{actorId:actor.id,effectiveUserId:row.targetId,impersonationId:id,action:'impersonation.end',result:'SUCCESS',correlationId:req.requestId,metadata:{durationSeconds:Math.max(0,Math.floor((endedAt.getTime()-row.startedAt.getTime())/1000))}}});
  });
  res.clearCookie('ciptea_assisted',{path:'/api/v1'});return {ended:true};
 }
}
