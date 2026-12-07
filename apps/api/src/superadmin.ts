import { Controller, Get, Param, ParseUUIDPipe, Post, Query, Req } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { Database } from './database';
import { AuthRequest, InternalOnly, MunicipalOnly, Privileged, Require, SuperAdminOnly } from './security';
class Page {
 @IsOptional() @Type(()=>Number) @IsInt() @Min(1) page=1;
 @IsOptional() @Type(()=>Number) @IsInt() @Min(1) @Max(100) limit=20;
}
@SuperAdminOnly() @Privileged()
@InternalOnly()
@MunicipalOnly()
@Controller('superadmin')
export class SuperadminController {
 constructor(private db:Database){}
 @Require('dashboard.view','dashboard.statistics') @Get('dashboard')
 async dashboard(){
  const [activeUsers,inactiveUsers,lockedUsers,activeSessions]=await this.db.$transaction([
   this.db.user.count({where:{active:true}}),this.db.user.count({where:{active:false}}),
   this.db.user.count({where:{lockedUntil:{gt:new Date()}}}),
   this.db.$queryRaw<Array<{count:bigint}>>`SELECT count(*) AS count FROM auth_sessions s JOIN users u ON u.id=s.user_id WHERE s.revoked_at IS NULL AND s.expires_at>now() AND u.active AND s.authz_version=u.authz_version`,
  ]);return {activeUsers,inactiveUsers,lockedUsers,activeSessions:Number(activeSessions[0].count)};
 }
 @Require('sessions.list') @Get('sessions')
 sessions(@Query() p:Page){return this.db.authSession.findMany({skip:(p.page-1)*p.limit,take:p.limit,orderBy:{createdAt:'desc'},select:{id:true,userId:true,createdAt:true,expiresAt:true,revokedAt:true,lastSeenAt:true,mfaVerifiedAt:true}});}
 @Require('sessions.revoke') @Post('sessions/:id/revoke')
 async revoke(@Param('id',ParseUUIDPipe) id:string,@Req() req:AuthRequest){
  return this.db.$transaction(async tx=>{
   await tx.authSession.update({where:{id},data:{revokedAt:new Date()}});
   await tx.impersonationSession.updateMany({where:{parentSessionId:id,endedAt:null},data:{endedAt:new Date(),endReason:'PARENT_REVOKED'}});
   await tx.auditEvent.create({data:{actorId:req.actor!.id,action:'sessions.revoke',entityType:'AuthSession',entityId:id,result:'SUCCESS',correlationId:req.requestId}});
   return {success:true};
  });
 }
 @Require('audit.list') @Get('audit')
 audit(@Query() p:Page){return this.events(p);}
 @Require('audit.view','users.view') @Get('users/:id/activity')
 activity(@Param('id',ParseUUIDPipe) id:string,@Query() p:Page){return this.events(p,id);}
 private async events(p:Page,actorId?:string){
  const rows=await this.db.auditEvent.findMany({where:actorId?{OR:[{actorId},{effectiveUserId:actorId}]}:{},skip:(p.page-1)*p.limit,take:p.limit,orderBy:{occurredAt:'desc'},select:{id:true,actorId:true,effectiveUserId:true,action:true,entityType:true,entityId:true,result:true,correlationId:true,occurredAt:true,metadata:true}});
  return rows.map(({metadata,...row})=>{
   const values=metadata && typeof metadata==='object' && !Array.isArray(metadata)?metadata:{};
   return {...row,request:row.action==='api.request'?{method:typeof values.method==='string'?values.method:null,route:typeof values.route==='string'?values.route:null}:null};
  });
 }
}
