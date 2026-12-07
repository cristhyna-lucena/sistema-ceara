import {Body,Controller,Delete,ForbiddenException,Get,Injectable,OnModuleDestroy,OnModuleInit,Post,Req,ServiceUnavailableException} from '@nestjs/common';
import {IsBoolean,IsIn,IsOptional,IsString,IsUUID,Matches} from 'class-validator';
import {randomUUID} from 'node:crypto';
import {Database} from './database';
import {AuthRequest,Require} from './security';
import {checkedActor,requireScope} from './business-common';
import {decrypt,encrypt,lookup} from './crypto';
export function pushConfigured(){return process.env.EXPO_PUSH_ENABLED==='true'&&!!process.env.EXPO_PUSH_ACCESS_TOKEN&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(process.env.EXPO_PUSH_PROJECT_ID||'');}
export function pushPayload(to:string){return {to,title:'CIPTEA Ibiapina',body:'Há uma atualização na sua conta. Entre no aplicativo para consultar.',sound:'default',channelId:'account-updates',ttl:3600,data:{screen:'notifications'}};}
class Registration {
 @IsString() @Matches(/^(ExpoPushToken|ExponentPushToken)\[[A-Za-z0-9_-]{10,200}\]$/) token!:string;
 @IsIn(['IOS','ANDROID']) platform!:'IOS'|'ANDROID';
 @IsUUID() projectId!:string;
 @IsOptional() @IsBoolean() refresh?:boolean;
}
@Controller('mobile/push')
export class PushController {
 constructor(private db:Database){}
 private async own(req:AuthRequest){
  const session=await this.db.authSession.findUnique({where:{id:req.actor!.sessionId}});
  if(req.actor!.context!=='CITIZEN'||session?.audience!=='MOBILE')throw new ForbiddenException();
  requireScope(req.actor!,'notifications.list','OWN');
 }
 @Require('notifications.list') @Get()
 async status(@Req() req:AuthRequest){await this.own(req);return {configured:pushConfigured(),registered:!!await this.db.deviceToken.count({where:{userId:req.actor!.id,sessionId:req.actor!.sessionId,revokedAt:null,projectId:process.env.EXPO_PUSH_PROJECT_ID||null}})};}
 @Require('notifications.list') @Post()
 async register(@Req() req:AuthRequest,@Body() dto:Registration){
  await this.own(req);if(!pushConfigured())throw new ServiceUnavailableException('Alertas remotos aguardam configuração do ambiente.');
  if(dto.projectId!==process.env.EXPO_PUSH_PROJECT_ID)throw new ForbiddenException('Projeto de notificações inválido.');
  const registered=await this.db.$transaction(async tx=>{
   const actor=await checkedActor(tx,req.actor!);requireScope(actor,'notifications.list','OWN');
   await tx.$queryRaw`SELECT id FROM auth_sessions WHERE id=${actor.sessionId}::uuid FOR UPDATE`;
   if(dto.refresh&&!await tx.deviceToken.count({where:{sessionId:actor.sessionId,userId:actor.id,revokedAt:null}}))return false;
   const tokenHash=lookup(dto.token,'push-token');
   await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${tokenHash}))`;
   const existing=await tx.deviceToken.findUnique({where:{tokenHash}}),id=existing?.id||randomUUID();
   // Keep only one current registration for this authenticated installation/session.
   await tx.deviceToken.updateMany({where:{sessionId:actor.sessionId,revokedAt:null,NOT:{id}},data:{revokedAt:new Date()}});
   const unchanged=existing?.sessionId===actor.sessionId&&!existing.revokedAt&&existing.projectId===dto.projectId;
   const data={userId:actor.id,sessionId:actor.sessionId,projectId:dto.projectId,platform:dto.platform,tokenEncrypted:encrypt(dto.token,`push:${id}:token`),revokedAt:null,...(!unchanged?{registeredAt:new Date()}: {})};
   await tx.deviceToken.upsert({where:{tokenHash},create:{id,tokenHash,...data},update:data});
   return true;
  });return {registered};
 }
 @Require('notifications.list') @Delete()
 async revoke(@Req() req:AuthRequest){await this.own(req);await this.db.$transaction(async tx=>{await tx.$queryRaw`SELECT id FROM auth_sessions WHERE id=${req.actor!.sessionId}::uuid FOR UPDATE`;await tx.deviceToken.updateMany({where:{userId:req.actor!.id,sessionId:req.actor!.sessionId,revokedAt:null},data:{revokedAt:new Date()}});});return {registered:false};}
}
@Injectable()
export class PushWorker implements OnModuleInit,OnModuleDestroy {
 private timer?:ReturnType<typeof setInterval>;private pending?:Promise<void>;
 constructor(private db:Database){}
 onModuleInit(){if(!pushConfigured())return;this.timer=setInterval(()=>{if(!this.pending)this.pending=this.tick().catch(()=>console.error('Falha operacional no worker push.')).finally(()=>{this.pending=undefined;});},5000);this.timer.unref();}
 async onModuleDestroy(){if(this.timer)clearInterval(this.timer);await this.pending;}
 async eligible(deviceId:string,sessionId:string){
  const device=await this.db.deviceToken.findUnique({where:{id:deviceId},include:{session:{include:{user:true}}}});
  const s=device?.session,u=s?.user;
  if(!device||device.revokedAt||device.sessionId!==sessionId||device.projectId!==process.env.EXPO_PUSH_PROJECT_ID||!s||s.audience!=='MOBILE'||s.revokedAt||s.expiresAt<=new Date()||!u?.active||u.context!=='CITIZEN'||!u.emailVerifiedAt||s.authzVersion!==u.authzVersion||u.id!==device.userId)return null;
  if(!await this.db.userRole.count({where:{userId:u.id,revokedAt:null,role:{active:true,permissions:{some:{scope:'OWN',permission:{code:'notifications.list'}}}}}}))return null;
  return device;
 }
 async call(endpoint:'send'|'getReceipts',body:unknown):Promise<any>{
  const response=await fetch('https://exp.host/--/api/v2/push/'+endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),headers:{'content-type':'application/json',Authorization:'Bearer '+process.env.EXPO_PUSH_ACCESS_TOKEN},body:JSON.stringify(body)});
  if(!response.ok){const error=new Error('PUSH_HTTP');Object.assign(error,{terminal:response.status!==429&&response.status<500});throw error;}
  return response.json();
 }
 async tick(){
  if(!pushConfigured())return;
  // Discover all transactional account notifications without coupling each producer to a provider.
  await this.db.$executeRaw`
   INSERT INTO push_deliveries(id,notification_id,device_id,session_id)
   SELECT gen_random_uuid(),n.id,d.id,d.session_id FROM notifications n JOIN device_tokens d ON d.user_id=n.user_id
   JOIN auth_sessions s ON s.id=d.session_id JOIN users u ON u.id=s.user_id
   WHERE n.read_at IS NULL AND n.created_at>=d.registered_at AND n.created_at>now()-interval '24 hours'
   AND d.revoked_at IS NULL AND d.project_id=${process.env.EXPO_PUSH_PROJECT_ID}::uuid
   AND s.audience='MOBILE' AND s.revoked_at IS NULL AND s.expires_at>now() AND u.active=true AND s.authz_version=u.authz_version
   ON CONFLICT(notification_id,device_id) DO NOTHING`;
  const rows=await this.db.$queryRaw<Array<{id:string;attempts:number;ticket_id:string|null}>>`
   UPDATE push_deliveries SET lease_until=now()+interval '60 seconds',attempts=attempts+CASE WHEN ticket_id IS NULL THEN 1 ELSE 0 END
   WHERE id=(SELECT id FROM push_deliveries WHERE status IN ('PENDING','RECEIPT') AND next_run_at<=now()
   AND (lease_until IS NULL OR lease_until<now()) ORDER BY next_run_at FOR UPDATE SKIP LOCKED LIMIT 1)
   RETURNING id,attempts,ticket_id`;
  const claimed=rows[0];if(!claimed)return;
  const delivery=await this.db.pushDelivery.findUniqueOrThrow({where:{id:claimed.id},include:{notification:true}});
  const update=(data:Parameters<Database['pushDelivery']['update']>[0]['data'])=>this.db.pushDelivery.update({where:{id:delivery.id},data:{leaseUntil:null,...data}});
  const device=await this.eligible(delivery.deviceId,delivery.sessionId);
  if(!device||device.userId!==delivery.notification.userId||(!delivery.ticketId&&(delivery.notification.readAt||delivery.notification.createdAt.getTime()<Date.now()-24*3600000||delivery.notification.createdAt<device.registeredAt))){await update({status:'CANCELLED'});return;}
  try{
   if(delivery.ticketId){
    const result=await this.call('getReceipts',{ids:[delivery.ticketId]}),receipt=result?.data?.[delivery.ticketId];
    if(!receipt){if(delivery.receiptChecks>=20||delivery.createdAt.getTime()<Date.now()-24*3600000){await update({status:'UNKNOWN'});return;}await update({receiptChecks:{increment:1},nextRunAt:new Date(Date.now()+15*60000)});return;}
    if(receipt.status==='ok'){await update({status:'ACCEPTED'});return;}
    if(receipt.status!=='error')throw Error('INVALID_RECEIPT');
    if(receipt.details?.error==='DeviceNotRegistered')await this.db.deviceToken.updateMany({where:{id:device.id,sessionId:delivery.sessionId},data:{revokedAt:new Date()}});
    await update({status:'FAILED'});return;
   }
   const result=await this.call('send',pushPayload(decrypt(device.tokenEncrypted,`push:${device.id}:token`))),ticket=Array.isArray(result?.data)?result.data[0]:result?.data;
   if(ticket?.status==='ok'&&typeof ticket.id==='string'&&ticket.id.length<200){await update({status:'RECEIPT',ticketId:ticket.id,nextRunAt:new Date(Date.now()+15*60000)});return;}
   if(ticket?.details?.error==='DeviceNotRegistered')await this.db.deviceToken.updateMany({where:{id:device.id,sessionId:delivery.sessionId},data:{revokedAt:new Date()}});
   if(ticket?.status==='error'&&ticket.details?.error!=='MessageRateExceeded'){await update({status:'FAILED'});return;}
   throw Error('PUSH_RETRY');
  }catch(error){
   const failed=(error as {terminal?:boolean}).terminal||(!delivery.ticketId&&claimed.attempts>=5)||(delivery.ticketId&&delivery.receiptChecks>=20);
   await update({status:failed?'FAILED':delivery.ticketId?'RECEIPT':'PENDING',...(delivery.ticketId?{receiptChecks:{increment:1}}:{}),nextRunAt:new Date(Date.now()+Math.min(3600000,30000*2**Math.min(claimed.attempts,7)))});
  }
 }
}
