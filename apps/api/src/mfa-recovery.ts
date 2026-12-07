import { Body, Controller, ForbiddenException, Get, HttpCode, HttpException, Post, Req, Res, UnauthorizedException, UnprocessableEntityException } from '@nestjs/common';
import { IsBoolean, IsEmail, IsInt, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Prisma } from '@prisma/client';
import * as argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { Response } from 'express';
import { Database } from './database';
import { AuthRequest, InternalOnly, MunicipalOnly, Privileged, Public, Require, token } from './security';
import { audit, checkedActor } from './business-common';
import { lookup } from './crypto';
import { enqueueEmail, requireMailConfiguration } from './mail';

class RecoveryPolicy {
 @IsBoolean() approved!: boolean;
 @IsString() @MinLength(10) @MaxLength(500) reference!: string;
 @IsInt() @Min(2) @Max(20) count!: number;
 @IsInt() @Min(1) @Max(3650) validityDays!: number;
}
class RecoverDto {
 @IsEmail() @MaxLength(254) email!: string;
 @IsString() @MinLength(1) @MaxLength(128) password!: string;
 @IsString() @Matches(/^[A-Za-z0-9_-]{32}$/) code!: string;
}
const key = 'mfa.recovery.policy';
async function approvedPolicy(tx: Prisma.TransactionClient) {
 await tx.$queryRaw`SELECT id FROM settings WHERE key=${key} FOR SHARE`;
 const value=(await tx.setting.findUnique({where:{key}}))?.value as unknown as RecoveryPolicy;
 if (!value?.approved || typeof value.reference!=='string' || value.reference.trim().length<10 || !Number.isInteger(value.count) || value.count<2 || value.count>20 || !Number.isInteger(value.validityDays) || value.validityDays<1 || value.validityDays>3650) throw new UnprocessableEntityException('Recuperação do autenticador depende da política municipal homologada.');
 return value;
}
@Controller('admin/mfa-recovery-policy') @InternalOnly() @MunicipalOnly() @Privileged()
export class MfaRecoveryPolicyController {
 constructor(private db:Database) {}
 @Require('settings.view') @Get() async get() {return (await this.db.setting.findUnique({where:{key},select:{value:true}}))?.value||{approved:false};}
 @Require('settings.edit') @Post() async save(@Req() req:AuthRequest,@Body() dto:RecoveryPolicy) {
  return this.db.$transaction(async tx=>{
   await tx.$executeRaw`SELECT pg_advisory_xact_lock(731010)`;
   await tx.$queryRaw`SELECT id FROM settings WHERE key=${key} FOR UPDATE`;
   const actor=await checkedActor(tx,req.actor!);
   const value={approved:dto.approved,reference:dto.reference.trim(),count:dto.count,validityDays:dto.validityDays};
   if(value.reference.length<10)throw new UnprocessableEntityException('Informe a referência da política homologada.');
   const row=await tx.setting.upsert({where:{key},create:{key,value,updatedBy:actor.id},update:{value,updatedBy:actor.id}});
   await audit(tx,actor,'settings.edit','Setting',row.id,req.requestId,'Configuração da política de recuperação do autenticador');return value;
  });
 }
}
@Controller('auth/mfa/recovery')
export class MfaRecoveryController {
 private fallback=argon2.hash(token(),{type:argon2.argon2id,memoryCost:65536,timeCost:3,parallelism:1});
 constructor(private db:Database) {}
 @Require() @Privileged() @Get() async status(@Req() req:AuthRequest,@Res({passthrough:true}) res:Response) {
  res.set('Cache-Control','no-store');
  const codes=await this.db.authToken.findMany({where:{userId:req.actor!.id,kind:'MFA_RECOVERY',usedAt:null,expiresAt:{gt:new Date()}},select:{expiresAt:true}});
  return {remaining:codes.length,expiresAt:codes[0]?.expiresAt||null};
 }
 @Require() @Privileged() @Post('codes') @HttpCode(200)
 async generate(@Req() req:AuthRequest,@Res({passthrough:true}) res:Response) {
  requireMailConfiguration();res.set('Cache-Control','no-store');
  return this.db.$transaction(async tx=>{
   const policy=await approvedPolicy(tx);
   await tx.$queryRaw`SELECT id FROM users WHERE id=${req.actor!.id}::uuid FOR UPDATE`;
   const actor=await checkedActor(tx,req.actor!);
   if(!await tx.mfaCredential.count({where:{userId:actor.id,revokedAt:null,enabledAt:{not:null}}}))throw new UnprocessableEntityException('Confirme o autenticador antes de gerar códigos.');
   const codes=Array.from({length:policy.count},()=>randomBytes(24).toString('base64url'));
   const expiresAt=new Date(Date.now()+policy.validityDays*86400000);
   await tx.authToken.updateMany({where:{userId:actor.id,kind:'MFA_RECOVERY',usedAt:null},data:{usedAt:new Date()}});
   await tx.authToken.createMany({data:codes.map(code=>({userId:actor.id,kind:'MFA_RECOVERY' as const,tokenHash:lookup(code,'mfa-recovery'),expiresAt}))});
   const user=await tx.user.findUniqueOrThrow({where:{id:actor.id}});
   await enqueueEmail(tx,user.email,'Códigos de emergência do autenticador','Novos códigos de emergência foram gerados na sua conta. Os códigos anteriores foram cancelados. Os códigos secretos não são enviados por e-mail. Se você não reconhece esta ação, procure o atendimento responsável.');
   await audit(tx,actor,'mfa.recovery_codes.generate','User',actor.id,req.requestId);
   return {codes,expiresAt};
  });
 }
 @Public() @Post() @HttpCode(200)
 async recover(@Req() req:AuthRequest,@Body() dto:RecoverDto,@Res({passthrough:true}) res:Response) {
  if(req.get('origin')&&req.get('origin')!==process.env.WEB_ORIGIN)throw new ForbiddenException('Origem inválida.');
  requireMailConfiguration();res.set('Cache-Control','no-store');
  const email=dto.email.trim().toLowerCase(),minute=Math.floor(Date.now()/60000);
  const bucket=lookup(`${email}:${minute}`,'mfa-recovery-limit');
  const rate=await this.db.rateLimit.upsert({where:{key:bucket},create:{key:bucket,count:1,expiresAt:new Date((minute+2)*60000)},update:{count:{increment:1}}});
  if(rate.count>5)throw new HttpException('Limite de tentativas excedido.',429);
  const found=await this.db.user.findUnique({where:{email}});
  const validPassword=await argon2.verify(found?.passwordHash||await this.fallback,dto.password);
  const recovered=await this.db.$transaction(async tx=>{
   await approvedPolicy(tx);
   if(!found)return false;
   await tx.$queryRaw`SELECT id FROM users WHERE id=${found.id}::uuid FOR UPDATE`;
   const user=await tx.user.findUniqueOrThrow({where:{id:found.id}});
   const code=await tx.authToken.findUnique({where:{tokenHash:lookup(dto.code,'mfa-recovery')}});
   if(!validPassword||user.passwordHash!==found.passwordHash||!user.active||(user.lockedUntil&&user.lockedUntil>new Date())||!code||code.userId!==user.id||code.kind!=='MFA_RECOVERY'||code.usedAt||code.expiresAt<=new Date()||!await tx.mfaCredential.count({where:{userId:user.id,revokedAt:null,enabledAt:{not:null}}})) {
    await tx.auditEvent.create({data:{actorId:user.id,action:'mfa.recover',result:'DENIED',correlationId:req.requestId}});return false;
   }
   // Consume all old recovery/reset tokens when replacing the authentication factor.
   await tx.authToken.updateMany({where:{userId:user.id,usedAt:null},data:{usedAt:new Date()}});
   await tx.mfaCredential.updateMany({where:{userId:user.id,revokedAt:null},data:{revokedAt:new Date()}});
   await tx.user.update({where:{id:user.id},data:{authzVersion:{increment:1}}});
   await tx.authSession.updateMany({where:{userId:user.id,revokedAt:null},data:{revokedAt:new Date()}});
   await tx.impersonationSession.updateMany({where:{endedAt:null,OR:[{actorId:user.id},{targetId:user.id}]},data:{endedAt:new Date(),endReason:'MFA_RECOVERED'}});
   await enqueueEmail(tx,user.email,'Recuperação do autenticador','A recuperação do autenticador foi concluída com senha e código de emergência. As sessões, o autenticador e os códigos anteriores foram cancelados. Entre na sua conta e configure um novo autenticador. Se não reconhece esta ação, procure o atendimento responsável.');
   await tx.auditEvent.create({data:{actorId:user.id,effectiveUserId:user.id,action:'mfa.recover',result:'SUCCESS',correlationId:req.requestId}});return true;
  });
  if(!recovered)throw new UnauthorizedException('Não foi possível recuperar com os dados informados.');
  res.clearCookie('ciptea_session',{path:'/api/v1'});res.clearCookie('ciptea_csrf',{path:'/'});res.clearCookie('ciptea_assisted',{path:'/api/v1'});
  return {recovered:true,message:'Entre novamente e configure um novo autenticador. As sessões e os códigos antigos foram cancelados.'};
 }
}
