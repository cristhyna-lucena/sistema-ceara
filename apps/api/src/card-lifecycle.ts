import {BadRequestException,Body,ConflictException,Controller,Get,Param,ParseUUIDPipe,Patch,Post,Req,UnprocessableEntityException} from '@nestjs/common';
import {IsBoolean,IsInt,IsString,Max,MaxLength,Min,MinLength} from 'class-validator';
import {Prisma} from '@prisma/client';
import {randomUUID} from 'node:crypto';
import {Database} from './database';
import {AuthRequest,InternalOnly,Privileged,Require} from './security';
import {audit,checkedActor,requireScope} from './business-common';
import {decodePerson} from './beneficiaries';
import {encrypt,lookup} from './crypto';
import {municipalDate} from './dates';
export class LifecyclePolicy {
 @IsBoolean() approved!:boolean;
 @IsBoolean() allowRenew!:boolean;
 @IsBoolean() allowReissue!:boolean;
 @IsInt() @Min(0) @Max(36500) renewalWindowDays!:number;
 @IsString() @MinLength(5) @MaxLength(250) reference!:string;
}
export async function lifecyclePolicy(tx:Prisma.TransactionClient|Database){
 await tx.$queryRaw`SELECT id FROM settings WHERE key='cards.lifecycle' FOR SHARE`;
 const record=await tx.setting.findUnique({where:{key:'cards.lifecycle'}}),p=record?.value as unknown as LifecyclePolicy|undefined;
 if(!p?.approved||typeof p.allowRenew!=='boolean'||typeof p.allowReissue!=='boolean'||!Number.isInteger(p.renewalWindowDays)||p.renewalWindowDays<0||p.renewalWindowDays>36500||typeof p.reference!=='string'||p.reference.length<5)throw new UnprocessableEntityException('Regras de renovação e segunda via ainda não homologadas.');return p;
}
export async function lifecycleSource(tx:Prisma.TransactionClient|Database,id:string,kind:string){
 const p=await lifecyclePolicy(tx),card=await tx.card.findUnique({where:{id}});
 if(!card||card.status!=='ACTIVE'||!card.validUntil)throw new ConflictException('Carteira de origem indisponível ou substituída.');
 const today=municipalDate(),end=card.validUntil.toISOString().slice(0,10);
 if(kind==='RENEW'){
  const window=new Date(new Date(end+'T00:00:00Z').getTime()-p.renewalWindowDays*86400000).toISOString().slice(0,10);
  if(!p.allowRenew||today<window)throw new UnprocessableEntityException('Renovação não autorizada para esta carteira neste período.');
 }else if(kind!=='REISSUE'||!p.allowReissue||end<today)throw new UnprocessableEntityException('Segunda via não autorizada para esta carteira.');
 return card;
}
class LifecycleReason { @IsString() @MinLength(10) @MaxLength(1000) reason!:string; }
@Controller()
export class CardLifecycleController {
 constructor(private db:Database){}
 @InternalOnly() @Privileged() @Require('settings.view') @Get('admin/cards/lifecycle-policy')
 async policy(@Req() req:AuthRequest){requireScope(req.actor!,'settings.view','MUNICIPAL');return (await this.db.setting.findUnique({where:{key:'cards.lifecycle'}}))?.value||{approved:false,allowRenew:false,allowReissue:false,renewalWindowDays:0,reference:''};}
 @InternalOnly() @Privileged() @Require('settings.edit') @Patch('admin/cards/lifecycle-policy')
 async save(@Req() req:AuthRequest,@Body() dto:LifecyclePolicy){return this.db.$transaction(async tx=>{const actor=await checkedActor(tx,req.actor!);requireScope(actor,'settings.edit','MUNICIPAL');const value=JSON.parse(JSON.stringify(dto));const setting=await tx.setting.upsert({where:{key:'cards.lifecycle'},create:{key:'cards.lifecycle',value,updatedBy:actor.id},update:{value,updatedBy:actor.id}});await audit(tx,actor,'settings.edit','Setting',setting.id,req.requestId,'Configuração formal de renovação e segunda via');return value;});}
 @Require('cards.view') @Get('cards/:id/lifecycle-options')
 async options(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){
  const card=await this.db.card.findFirst({where:{id,beneficiary:{archivedAt:null,links:{some:{userId:req.actor!.id,status:'VERIFIED'}}}}});
  if(!card)return {renew:false,reissue:false};
  const result={renew:false,reissue:false};for(const [key,kind,action]of[['renew','RENEW','cards.renew'],['reissue','REISSUE','cards.reissue']] as const){if(!req.actor!.grants.some(g=>g.code===action&&g.scope==='OWN'))continue;try{await lifecycleSource(this.db,id,kind);result[key]=true;}catch{}}
  return result;
 }
 @Require('cards.renew','applications.create','beneficiaries.view_sensitive') @Post('cards/:id/renew')
 renew(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Body() dto:LifecycleReason){return this.create(req,id,dto,'RENEW');}
 @Require('cards.reissue','applications.create','beneficiaries.view_sensitive') @Post('cards/:id/reissue')
 reissue(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Body() dto:LifecycleReason){return this.create(req,id,dto,'REISSUE');}
 private async create(req:AuthRequest,id:string,dto:LifecycleReason,kind:'RENEW'|'REISSUE'){
  const key=req.get('idempotency-key');if(!key||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(key))throw new BadRequestException('Informe Idempotency-Key UUID v4.');
  return this.db.$transaction(async tx=>{
   const actor=await checkedActor(tx,req.actor!);const action=kind==='RENEW'?'cards.renew':'cards.reissue';for(const code of [action,'applications.create','beneficiaries.view_sensitive'])requireScope(actor,code,'OWN');
   const visible=await tx.card.findFirst({where:{id,beneficiary:{archivedAt:null,links:{some:{userId:actor.id,status:'VERIFIED'}}}}});if(!visible)throw new ConflictException('Carteira indisponível para este acesso.');
   await tx.$queryRaw`SELECT id FROM beneficiaries WHERE id=${visible.beneficiaryId}::uuid FOR UPDATE`;
   const links=await tx.$queryRaw<Array<{id:string}>>`SELECT id FROM beneficiary_links WHERE beneficiary_id=${visible.beneficiaryId}::uuid AND user_id=${actor.id}::uuid AND status='VERIFIED' FOR SHARE`;
   if(!links.length||!await tx.beneficiary.count({where:{id:visible.beneficiaryId,archivedAt:null}}))throw new ConflictException('Vínculo indisponível.');
   const old=await tx.commandReceipt.findUnique({where:{userId_action_entityId_key:{userId:actor.id,action,entityId:id,key}}});const bodyHash=lookup(JSON.stringify(dto),'card-lifecycle');
   if(old){if(old.bodyHash!==bodyHash)throw new ConflictException('Chave reutilizada com dados diferentes.');return old.result;}
   const source=await lifecycleSource(tx,id,kind);
   if(await tx.application.count({where:{sourceCardId:id,status:{in:['DRAFT','SUBMITTED','IN_REVIEW','NEEDS_COMPLEMENT','APPROVED']}}}))throw new ConflictException('Já existe solicitação de renovação ou segunda via em andamento.');
   const beneficiary=await tx.beneficiary.findUniqueOrThrow({where:{id:source.beneficiaryId}}),appId=randomUUID();
   const result=await tx.application.create({data:{id:appId,beneficiaryId:source.beneficiaryId,requesterId:actor.id,sourceCardId:id,requestKind:kind,formSnapshotEncrypted:encrypt(JSON.stringify(decodePerson(beneficiary)),`application:${appId}:form`)},select:{id:true,status:true,version:true,sourceCardId:true,requestKind:true}});
   await tx.applicationEvent.create({data:{applicationId:appId,actorId:actor.id,action,toStatus:'DRAFT',reasonEncrypted:encrypt(dto.reason,`application:${appId}:event`)}});
   await audit(tx,actor,action,'Application',appId,req.requestId);
   await tx.commandReceipt.create({data:{userId:actor.id,action,entityId:id,key,bodyHash,result}});return result;
  });
 }
}
