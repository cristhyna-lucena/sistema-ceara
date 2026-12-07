import { Body, Controller, ForbiddenException, Get, HttpCode, Injectable, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { Response } from 'express';
import * as argon2 from 'argon2';
import type { LoginInput } from '@ciptea/contracts';
import { Database } from './database';
import { AuthRequest, hash, Public, Require, token } from './security';
export class LoginDto implements LoginInput {
 @IsEmail() @MaxLength(254) email!: string;
 @IsString() @MinLength(1) @MaxLength(128) password!: string;
}
@Injectable()
export class AuthService {
 constructor(private db: Database) {}
 async login(dto: LoginDto, mobile = false) {
  const email = dto.email.trim().toLowerCase();
  // Uma verificação Argon2 também para contas inexistentes reduz diferenças de tempo.
  const user = await this.db.user.findUnique({ where: { email } });
  const fallback = await this.fallbackHash;
  const valid = await argon2.verify(user?.passwordHash || fallback, dto.password);
  return this.db.$transaction(async tx => {
   // Serializa tentativas e mudanças de bloqueio para a mesma conta.
   if (user) await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id}::uuid FOR UPDATE`;
   const current = user ? await tx.user.findUnique({ where: { id: user.id } }) : null;
   if (!current || !current.active || (current.context === 'CITIZEN' && !current.emailVerifiedAt) || (current.lockedUntil && current.lockedUntil > new Date())) {
    await tx.auditEvent.create({ data: { actorId: current?.id, action: 'auth.login', result: 'DENIED', correlationId: token() } });
    return null;
   }
   if (!valid || current.passwordHash !== user?.passwordHash) {
    const attempts = current.failedAttempts + 1;
    await tx.user.update({ where: { id: current.id }, data: { failedAttempts: attempts >= 5 ? 0 : attempts, lockedUntil: attempts >= 5 ? new Date(Date.now()+15*60_000) : null } });
    await tx.auditEvent.create({ data: { actorId: current.id, action: 'auth.login', result: 'DENIED', correlationId: token() } });
    return null;
   }
   if (mobile && current.context !== 'CITIZEN') {
    await tx.auditEvent.create({data:{actorId:current.id,action:'auth.mobile.login',result:'DENIED',correlationId:token()}});
    return null;
   }
   await tx.user.update({ where: { id: current.id }, data: { failedAttempts: 0, lockedUntil: null } });
   const raw = mobile ? 'ma_' + token() : token(); const csrf = token();
   const refresh = mobile ? 'mr_' + token() : undefined;
   const accessExpiresAt = mobile ? new Date(Date.now()+15*60_000) : null;
   const session = await tx.authSession.create({ data: { userId: current.id, tokenHash: hash(raw), csrfHash: hash(csrf), authzVersion: current.authzVersion, audience: mobile ? 'MOBILE' : 'WEB', accessExpiresAt, expiresAt: new Date(Date.now()+(mobile ? 30*24 : 8)*3600_000), ...(refresh ? {refreshTokens:{create:{tokenHash:hash(refresh)}}} : {}) } });
   await tx.auditEvent.create({ data: { actorId: current.id, action: 'auth.login', result: 'SUCCESS', correlationId: token() } });
   return { raw, csrf, expiresAt: session.expiresAt, accessExpiresAt, refresh };
  });
 }
 private fallbackHash = argon2.hash(token(), { type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 1 });
}
@Controller()
export class AuthController {
 constructor(private service: AuthService, private db: Database) {}
 @Public() @Post('auth/login') @HttpCode(200)
 async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response, @Req() req: AuthRequest) {
  if (req.get('origin') && req.get('origin') !== process.env.WEB_ORIGIN) throw new ForbiddenException('Origem inválida.');
  const result = await this.service.login(dto);
  if (!result) throw new UnauthorizedException('Credenciais inválidas ou acesso indisponível.');
  res.cookie('ciptea_session', result.raw, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/api/v1', expires: result.expiresAt });
  res.cookie('ciptea_csrf', result.csrf, { httpOnly: false, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', expires: result.expiresAt });
  return { csrfToken: result.csrf, expiresAt: result.expiresAt };
 }
 @Require() @Post('auth/logout') @HttpCode(200)
 async logout(@Req() req: AuthRequest, @Res({ passthrough: true }) res: Response) {
  await this.db.$transaction([
   this.db.authSession.update({ where: { id: req.actor!.sessionId }, data: { revokedAt: new Date() } }),
   this.db.impersonationSession.updateMany({where:{parentSessionId:req.actor!.sessionId,endedAt:null},data:{endedAt:new Date(),endReason:'LOGOUT'}}),
   this.db.auditEvent.create({ data: { actorId: req.actor!.id, action: 'auth.logout', result: 'SUCCESS', correlationId: req.requestId } }),
  ]);
  res.clearCookie('ciptea_assisted', { path: '/api/v1' });
  res.clearCookie('ciptea_session', { path: '/api/v1' });
  res.clearCookie('ciptea_csrf', { path: '/' });
  return { success: true };
 }
 @Require() @Get('me')
 async me(@Req() req: AuthRequest) {
  return this.db.user.findUnique({ where: { id: req.actor!.id }, select: { id: true, name: true, email: true, context: true, emailVerifiedAt: true } });
 }
 @Require() @Get('me/permissions')
 permissions(@Req() req: AuthRequest) { return { assisted: !!req.cookies?.ciptea_assisted, grants: req.actor!.grants, mfaVerified: req.actor!.mfa, roles: req.actor!.roleCodes }; }
}
