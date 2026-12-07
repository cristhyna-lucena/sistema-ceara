import { Body, Controller,Get,NotFoundException, Post, Patch, Param, ParseUUIDPipe, Req, ConflictException, ForbiddenException, HttpCode,UnprocessableEntityException } from '@nestjs/common';
import { ArrayMaxSize, ArrayUnique, IsArray, IsBoolean, IsEmail,IsInt,IsOptional, IsString, IsUUID, Length,Max, MaxLength,Min, MinLength } from 'class-validator';
import * as argon2 from 'argon2';
import { Database } from './database';
import { AuthRequest, InternalOnly, MunicipalOnly, Privileged, Public, Require, hash, token } from './security';
import { audit, checkedActor,requireScope } from './business-common';
import { enqueueEmail, requireMailConfiguration } from './mail';
import { assertDelegable } from './access-control';
class NameDto { @IsString() @MinLength(2) @MaxLength(160) name!: string; @IsOptional() @IsInt() @Min(1) @Max(2147483646) expectedAuthzVersion?:number; }
class InviteDto extends NameDto { @IsEmail() @MaxLength(254) email!: string; @IsArray() @ArrayMaxSize(20) @ArrayUnique() @IsUUID('4', { each: true }) roleIds!: string[]; }
class AcceptInvite { @IsString() @Length(43,43) token!: string; @IsString() @MinLength(12) @MaxLength(128) password!: string; }
@InternalOnly() @MunicipalOnly() @Privileged() @Controller('admin/users')
export class UsersController {
  constructor(private db: Database) {}
  @Require('users.view') @Get(':id') async detail(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){
    const row=await this.db.user.findUnique({where:{id},select:{id:true,name:true,email:true,context:true,active:true,lockedUntil:true,authzVersion:true,roles:{where:{revokedAt:null},select:{role:{select:{id:true,name:true,code:true,active:true,protected:true}}}}}});
    if(!row)throw new NotFoundException();return {...row,roles:row.roles.map(r=>r.role)};
  }
  @Require('users.edit') @Patch(':id') async edit(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: NameDto) {
    if(dto.name.trim().length<2)throw new UnprocessableEntityException('Informe um nome válido.');
    return this.change(req, id, 'users.edit', { name: dto.name.trim() },dto.expectedAuthzVersion);
  }
  @Require('users.activate') @Post(':id/activate') activate(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string) { return this.change(req,id,'users.activate',{ active: true }); }
  @Require('users.deactivate') @Post(':id/deactivate') deactivate(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string) { return this.change(req,id,'users.deactivate',{ active: false }); }
  @Require('users.unlock') @Post(':id/unlock') unlock(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string) { return this.change(req,id,'users.unlock',{ failedAttempts: 0, lockedUntil: null }); }
  private change(req: AuthRequest, id: string, action: string, data: object,expectedAuthzVersion?:number) {
    return this.db.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(82736411)`;
      const actor = await checkedActor(tx, req.actor!);requireScope(actor,action,'MUNICIPAL');
      if (id === actor.id) throw new ForbiddenException('Use o fluxo próprio para alterar sua conta.');
      await tx.$queryRaw`SELECT id FROM users WHERE id=${id}::uuid FOR UPDATE`;
      const target = await tx.user.findUnique({ where: { id }, include: { roles: { where: { revokedAt: null }, include: { role: { include: { permissions: { include: { permission: true } } } } } } } });
      if(!target)throw new NotFoundException();
      if(expectedAuthzVersion!==undefined&&expectedAuthzVersion!==target.authzVersion)throw new ConflictException('A conta foi alterada. Recarregue e confira antes de salvar.');
      if (target.roles.some(r => r.role.protected)) throw new ForbiddenException('Conta protegida exige procedimento próprio.');
      assertDelegable(actor.grants, target.roles.filter(r => r.role.active).flatMap(r => r.role.permissions.map(p => ({ code: p.permission.code, scope: p.scope }))));
      await tx.user.update({ where: { id }, data: { ...data, authzVersion: { increment: 1 } } });
      await tx.authSession.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
      await tx.impersonationSession.updateMany({ where: { endedAt: null, OR: [{ actorId: id }, { targetId: id }] }, data: { endedAt: new Date(), endReason: 'ACCOUNT_CHANGED' } });
      await audit(tx, actor, action, 'User', id, req.requestId); return { id, updated: true };
    });
  }
  @Require('users.invite','users.assign_roles') @Post('invite') async invite(@Req() req: AuthRequest, @Body() dto: InviteDto) {
    requireMailConfiguration();
    const email = dto.email.trim().toLowerCase();
    const randomPassword = await argon2.hash(token() + token(), { type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 1 });
    return this.db.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(82736411)`; const actor = await checkedActor(tx, req.actor!);
      if (await tx.user.count({ where: { email } })) throw new ConflictException('Já existe conta com esse e-mail.');
      const roles = await tx.role.findMany({ where: { id: { in: dto.roleIds }, active: true }, include: { permissions: { include: { permission: true } } } });
      if (roles.length !== dto.roleIds.length || roles.some(r => r.protected)) throw new ForbiddenException('Perfis protegidos ou indisponíveis.');
      assertDelegable(actor.grants, roles.flatMap(r => r.permissions.map(p => ({ code: p.permission.code, scope: p.scope }))));
      const user = await tx.user.create({ data: { email, name: dto.name.trim(), context: 'INTERNAL', passwordHash: randomPassword } });
      await tx.userRole.createMany({ data: roles.map(role => ({ userId: user.id, roleId: role.id, grantedBy: actor.id })) });
      const raw = token();
      await tx.authToken.create({ data: { userId: user.id, kind: 'INVITE', tokenHash: hash(raw), expiresAt: new Date(Date.now() + 24*3600_000) } });
      await enqueueEmail(tx, email, 'Convite de acesso', `Foi criado um convite para o portal. Defina sua própria senha: ${process.env.WEB_ORIGIN}/aceitar-convite#token=${raw}\nO convite expira em 24 horas.`);
      await audit(tx, actor, 'users.invite', 'User', user.id, req.requestId); return { id: user.id, invited: true };
    });
  }
}
@Controller('auth')
export class InvitationController {
  constructor(private db: Database) {}
  @Public() @Post('accept-invite') @HttpCode(200) async accept(@Body() dto: AcceptInvite, @Req() req: AuthRequest) {
    if (req.get('origin') && req.get('origin') !== process.env.WEB_ORIGIN) throw new ForbiddenException('Origem inválida.');
    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 1 });
    await this.db.$transaction(async tx => {
      const digest = hash(dto.token);
      const found = await tx.authToken.findUnique({ where: { tokenHash: digest } });
      if (!found) throw new ForbiddenException('Convite inválido ou expirado.');
      await tx.$queryRaw`SELECT id FROM users WHERE id=${found.userId}::uuid FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM auth_tokens WHERE id=${found.id}::uuid FOR UPDATE`;
      const current = await tx.authToken.findUniqueOrThrow({ where: { id: found.id }, include: { user: true } });
      if (current.kind !== 'INVITE' || current.usedAt || current.expiresAt <= new Date() || !current.user.active || current.user.context !== 'INTERNAL') throw new ForbiddenException('Convite inválido ou expirado.');
      await tx.authToken.update({ where: { id: current.id }, data: { usedAt: new Date() } });
      await tx.user.update({ where: { id: current.userId }, data: { passwordHash, emailVerifiedAt: new Date(), authzVersion: { increment: 1 } } });
      await tx.authSession.updateMany({ where: { userId: current.userId, revokedAt: null }, data: { revokedAt: new Date() } });
      await tx.auditEvent.create({ data: { actorId: current.userId, action: 'auth.accept_invite', result: 'SUCCESS', correlationId: req.requestId } });
    });
    return { accepted: true };
  }
}
