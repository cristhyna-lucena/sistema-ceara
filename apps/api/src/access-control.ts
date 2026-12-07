import { Body, ConflictException,NotFoundException,Controller, ForbiddenException, Get, Param, ParseUUIDPipe, Patch, Post, Put, Query, Req, UnprocessableEntityException } from '@nestjs/common';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayUnique, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { Prisma } from '@prisma/client';
import { Database } from './database';
import { AuthRequest, InternalOnly, MunicipalOnly, Privileged, Require } from './security';
import { Grant, permits, Scope } from './catalog';
import { checkedActor } from './business-common';
class PageDto {
 @IsOptional() @Type(()=>Number) @IsInt() @Min(1) page=1;
 @IsOptional() @Type(()=>Number) @IsInt() @Min(1) @Max(100) limit=20;
}
class RoleDto {
 @IsString() @Matches(/^[A-Z][A-Z0-9_]{2,49}$/) code!: string;
 @IsString() @MaxLength(100) name!: string;
}
class GrantDto {
 @IsString() @MaxLength(100) code!: string;
 @IsIn(['OWN','ASSIGNED','MUNICIPAL']) scope!: Scope;
}
class GrantsDto {
 @IsArray() @ArrayMaxSize(500) @ValidateNested({each:true}) @Type(()=>GrantDto) grants!: GrantDto[];
}
class RolesDto {
 @IsOptional() @IsInt() @Min(1) @Max(2147483646) expectedAuthzVersion?:number;
 @IsArray() @ArrayMaxSize(20) @ArrayUnique() @IsUUID('4',{each:true}) roleIds!: string[];
}
class RoleNameDto { @IsString() @MaxLength(100) name!: string; }
async function lock(tx: Prisma.TransactionClient) {
 await tx.$executeRaw`SELECT pg_advisory_xact_lock(82736411)`;
}
async function invalidate(tx: Prisma.TransactionClient, ids: string[]) {
 if(!ids.length)return;
 await tx.user.updateMany({where:{id:{in:ids}},data:{authzVersion:{increment:1}}});
 await tx.authSession.updateMany({where:{userId:{in:ids},revokedAt:null},data:{revokedAt:new Date()}});
 await tx.impersonationSession.updateMany({where:{endedAt:null,OR:[{actorId:{in:ids}},{targetId:{in:ids}}]},data:{endedAt:new Date(),endReason:'AUTHORIZATION_CHANGED'}});
}
export function assertDelegable(held: Grant[], requested: Grant[]) {
 if(requested.some(g=>!permits(held,g.code,g.scope)))throw new ForbiddenException('Concessão acima da autoridade delegável.');
}
@Privileged()
@InternalOnly()
@MunicipalOnly()
@Controller('admin')
export class AccessControlController {
 constructor(private db: Database) {}
 @Require('permissions.list') @Get('permissions')
 permissions(){return this.db.permission.findMany({orderBy:{code:'asc'},select:{code:true,resource:true,action:true,sensitive:true}});}
 @Require('roles.list') @Get('roles')
 roles(@Query() q:PageDto){return this.db.role.findMany({skip:(q.page-1)*q.limit,take:q.limit,orderBy:{code:'asc'},select:{id:true,code:true,name:true,active:true,protected:true}});}
 @Require('roles.view') @Get('roles/:id')
 async role(@Param('id',ParseUUIDPipe) id:string) {
  const role = await this.db.role.findUniqueOrThrow({where:{id},select:{id:true,code:true,name:true,active:true,protected:true,users:{where:{revokedAt:null},select:{userId:true}},permissions:{select:{scope:true,permission:{select:{code:true}}}}}});
  return {...role,permissions:role.permissions.map(p=>({code:p.permission.code,scope:p.scope}))};
 }
 @Require('roles.create') @Post('roles')
 async create(@Body() dto:RoleDto,@Req() req:AuthRequest){
  return this.db.$transaction(async tx=>{
   await lock(tx); await this.revalidate(tx,req);
   if(dto.name.trim().length<2)throw new UnprocessableEntityException('Informe o nome do perfil.');
   const role=await tx.role.create({data:{code:dto.code,name:dto.name.trim(),createdBy:req.actor!.id}});
   await tx.auditEvent.create({data:{actorId:req.actor!.id,action:'roles.create',entityType:'Role',entityId:role.id,result:'SUCCESS',correlationId:req.requestId}});
   return role;
  });
 }
 @Require('roles.edit') @Patch('roles/:id')
 async edit(@Param('id',ParseUUIDPipe) id:string,@Body() dto:RoleNameDto,@Req() req:AuthRequest) {
  return this.db.$transaction(async tx=>{
   await lock(tx);await this.revalidate(tx,req);const role=await this.changeableRole(tx,id,req);
   if(dto.name.trim().length<2)throw new UnprocessableEntityException('Informe o nome do perfil.');
   const result=await tx.role.update({where:{id},data:{name:dto.name.trim()}});
   await tx.auditEvent.create({data:{actorId:req.actor!.id,action:'roles.edit',entityType:'Role',entityId:id,result:'SUCCESS',correlationId:req.requestId,metadata:{before:{name:role.name},after:{name:result.name}}}});return result;
  });
 }
 @Require('roles.clone','roles.create','roles.assign_permissions') @Post('roles/:id/clone')
 async clone(@Param('id',ParseUUIDPipe) id:string,@Body() dto:RoleDto,@Req() req:AuthRequest) {
  return this.db.$transaction(async tx=>{
   await lock(tx);await this.revalidate(tx,req);
   const source=await tx.role.findUniqueOrThrow({where:{id},include:{permissions:{include:{permission:true}}}});
   if(source.protected||!source.active)throw new ForbiddenException('Perfil protegido ou indisponível.');
   assertDelegable(req.actor!.grants,source.permissions.map(p=>({code:p.permission.code,scope:p.scope})));
   if(dto.name.trim().length<2)throw new UnprocessableEntityException('Informe o nome do perfil.');
   const result=await tx.role.create({data:{code:dto.code,name:dto.name.trim(),createdBy:req.actor!.id,permissions:{create:source.permissions.map(p=>({permissionId:p.permissionId,scope:p.scope,grantedBy:req.actor!.id}))}}});
   await tx.auditEvent.create({data:{actorId:req.actor!.id,action:'roles.clone',entityType:'Role',entityId:result.id,result:'SUCCESS',correlationId:req.requestId,metadata:{sourceId:id}}});return result;
  });
 }
 @Require('roles.deactivate') @Post('roles/:id/deactivate')
 async deactivate(@Param('id',ParseUUIDPipe) id:string,@Req() req:AuthRequest) {
  return this.db.$transaction(async tx=>{
   await lock(tx);await this.revalidate(tx,req);const role=await this.changeableRole(tx,id,req);
   if(!role.active)throw new UnprocessableEntityException('Perfil já desativado.');
   const result=await tx.role.update({where:{id},data:{active:false}});await invalidate(tx,role.users.map(u=>u.userId));
   await tx.auditEvent.create({data:{actorId:req.actor!.id,action:'roles.deactivate',entityType:'Role',entityId:id,result:'SUCCESS',correlationId:req.requestId}});return result;
  });
 }
 private async changeableRole(tx:Prisma.TransactionClient,id:string,req:AuthRequest) {
  const role=await tx.role.findUniqueOrThrow({where:{id},include:{users:{where:{revokedAt:null}},permissions:{include:{permission:true}}}});
  if(role.protected||role.users.some(u=>u.userId===req.actor!.id))throw new ForbiddenException('Perfil protegido ou vinculado ao próprio operador.');
  assertDelegable(req.actor!.grants,role.permissions.map(p=>({code:p.permission.code,scope:p.scope})));return role;
 }
 @Require('roles.assign_permissions') @Put('roles/:id/permissions')
 async replace(@Param('id',ParseUUIDPipe) id:string,@Body() dto:GrantsDto,@Req() req:AuthRequest){
  return this.db.$transaction(async tx=>{
   await lock(tx);
   // Revalida a sessão sob o mesmo lock usado por alterações de autorização.
   await this.revalidate(tx,req);
   const role=await tx.role.findUniqueOrThrow({where:{id},include:{users:{where:{revokedAt:null}},permissions:{include:{permission:true}}}});
   if(role.protected || role.users.some(u=>u.userId===req.actor!.id))throw new ForbiddenException('Perfil protegido ou vinculado ao próprio operador.');
   assertDelegable(req.actor!.grants,dto.grants);
   // Remover concessões também exige autoridade sobre as concessões existentes.
   assertDelegable(req.actor!.grants,role.permissions.map(p=>({code:p.permission.code,scope:p.scope})));
   const permissions=await tx.permission.findMany({where:{code:{in:dto.grants.map(g=>g.code)}}});
   if(dto.grants.some(g=>!permissions.some(p=>p.code===g.code)))throw new ForbiddenException('Permissão fora do catálogo.');
   await tx.rolePermission.deleteMany({where:{roleId:id}});
   await tx.rolePermission.createMany({data:dto.grants.map(g=>({roleId:id,permissionId:permissions.find(p=>p.code===g.code)!.id,scope:g.scope,grantedBy:req.actor!.id}))});
   await invalidate(tx,role.users.map(u=>u.userId));
   await tx.auditEvent.create({data:{actorId:req.actor!.id,action:'roles.assign_permissions',entityType:'Role',entityId:id,result:'SUCCESS',correlationId:req.requestId,metadata:{before:role.permissions.map(p=>({code:p.permission.code,scope:p.scope})),after:dto.grants.map(g=>({code:g.code,scope:g.scope}))}}});
   return {success:true};
  });
 }
 @Require('users.list') @Get('users')
 users(@Query() q:PageDto){return this.db.user.findMany({skip:(q.page-1)*q.limit,take:q.limit,orderBy:{createdAt:'desc'},select:{id:true,name:true,email:true,active:true,context:true,createdAt:true}});}
 @Require('users.assign_roles') @Put('users/:id/roles')
 async assign(@Param('id',ParseUUIDPipe) id:string,@Body() dto:RolesDto,@Req() req:AuthRequest){
  return this.db.$transaction(async tx=>{
   await lock(tx); await this.revalidate(tx,req);
   if(id===req.actor!.id)throw new ForbiddenException('Autoatribuição de perfis proibida.');
   const user=await tx.user.findUnique({where:{id},include:{roles:{where:{revokedAt:null},include:{role:{include:{permissions:{include:{permission:true}}}}}}}});
   if(!user)throw new NotFoundException();
   if(dto.expectedAuthzVersion!==undefined&&dto.expectedAuthzVersion!==user.authzVersion)throw new ConflictException('A conta foi alterada. Recarregue antes de atribuir perfis.');
   const roles=await tx.role.findMany({where:{id:{in:dto.roleIds},active:true},include:{permissions:{include:{permission:true}}}});
   if(roles.length!==dto.roleIds.length||roles.some(r=>r.protected)||user.roles.some(r=>r.role.protected))throw new ForbiddenException('Perfil protegido ou inválido.');
   if(user.context!=='INTERNAL')throw new ForbiddenException('Atribuição interna não altera contexto cidadão.');
   assertDelegable(req.actor!.grants,[...roles.flatMap(r=>r.permissions.map(p=>({code:p.permission.code,scope:p.scope}))),...user.roles.flatMap(r=>r.role.permissions.map(p=>({code:p.permission.code,scope:p.scope})))]);
   await tx.userRole.updateMany({where:{userId:id,revokedAt:null},data:{revokedAt:new Date()}});
   await tx.userRole.createMany({data:dto.roleIds.map(roleId=>({userId:id,roleId,grantedBy:req.actor!.id}))});
   await invalidate(tx,[id]);
   await tx.auditEvent.create({data:{actorId:req.actor!.id,action:'users.assign_roles',entityType:'User',entityId:id,result:'SUCCESS',correlationId:req.requestId,metadata:{before:user.roles.map(r=>r.roleId),after:dto.roleIds}}});
   return {success:true};
  });
 }
 private async revalidate(tx:Prisma.TransactionClient,req:AuthRequest){
  req.actor=await checkedActor(tx,req.actor!);
 }
}
