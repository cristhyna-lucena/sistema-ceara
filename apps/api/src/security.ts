import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { Request } from 'express';
import { Database } from './database';
import { Grant, permits } from './catalog';
export const Public = () => SetMetadata('policy', { public: true });
export const Require = (...codes: string[]) => SetMetadata('policy', { codes });
export const SuperAdminOnly = () => SetMetadata('superadmin', true);
export const InternalOnly = () => SetMetadata('internal', true);
export const MunicipalOnly = () => SetMetadata('municipal', true);
export const Privileged = () => SetMetadata('privileged', true);
export const hash = (value: string) => createHash('sha256').update(value).digest('hex');
export const token = () => randomBytes(32).toString('base64url');
export const safeEqual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export type Actor = { id: string; sessionId: string; grants: Grant[]; mfa: boolean; authzVersion: number; roleCodes: string[]; context: 'INTERNAL' | 'CITIZEN'; emailVerified: boolean };
export type AuthRequest = Request & { actor?: Actor; requestId: string };
@Injectable()
export class PolicyGuard implements CanActivate {
 constructor(private reflector: Reflector, private db: Database) {}
 async canActivate(context: ExecutionContext) {
  const policy = this.reflector.getAllAndOverride<{ public?: boolean; codes?: string[] }>('policy', [context.getHandler(), context.getClass()]);
  if (!policy) throw new ForbiddenException('Endpoint sem política de acesso.');
  const req = context.switchToHttp().getRequest<AuthRequest>();
  // A separate assisted cookie never grants access to ordinary application endpoints.
  if (req.cookies?.ciptea_assisted && !(/^\/api\/v1\/(superadmin\/impersonations\/(current|clear|[0-9a-f-]{36}\/end)|me(?:\/permissions)?|auth\/logout)$/.test(req.path))) {
   throw new ForbiddenException('Acesso assistido: somente consulta de suporte. Encerre o acesso para retornar à conta própria.');
  }
  if (policy.public) return true;
  const authorization = req.get('authorization');
  const mobile = authorization !== undefined;
  if (mobile && (req.get('origin') || req.cookies?.ciptea_session)) throw new ForbiddenException('Não misture credenciais web e móveis.');
  if (mobile && !/^Bearer ma_[A-Za-z0-9_-]{43}$/.test(authorization!)) throw new UnauthorizedException();
  const raw = mobile ? authorization!.slice(7) : req.cookies?.ciptea_session;
  if (typeof raw !== 'string') throw new UnauthorizedException();
  const session = await this.db.authSession.findUnique({ where: { tokenHash: hash(raw) }, include: { user: { include: { roles: { where: { revokedAt: null }, include: { role: { include: { permissions: { include: { permission: true } } } } } } } } } });
  if (!session || session.audience !== (mobile ? 'MOBILE' : 'WEB') || session.revokedAt || session.expiresAt <= new Date() || !session.user.active || session.authzVersion !== session.user.authzVersion || (mobile && (!session.accessExpiresAt || session.accessExpiresAt <= new Date() || session.user.context !== 'CITIZEN' || !session.user.emailVerifiedAt))) throw new UnauthorizedException();
  if (mobile && (/^\/api\/v1\/(admin|superadmin)(\/|$)/.test(req.path) || (req.path.startsWith('/api/v1/auth/') && req.path !== '/api/v1/auth/logout'))) throw new ForbiddenException('Aplicativo destinado à área da família.');
  const internal = this.reflector.getAllAndOverride<boolean>('internal', [context.getHandler(), context.getClass()]);
  if (internal && session.user.context !== 'INTERNAL') throw new ForbiddenException('Contexto interno obrigatório.');
  const grants: Grant[] = session.user.roles.filter(r => r.role.active).flatMap(r => r.role.permissions.map(p => ({ code: p.permission.code, scope: p.scope }))).filter(p => session.user.context !== 'CITIZEN' || p.scope === 'OWN');
  const roleCodes = session.user.roles.filter(r => r.role.active).map(r => r.role.code);
  req.actor = { id: session.userId, sessionId: session.id, grants, mfa: !!session.mfaVerifiedAt, authzVersion: session.authzVersion, roleCodes, context: session.user.context, emailVerified: !!session.user.emailVerifiedAt };
  if (!mobile && !['GET','HEAD','OPTIONS'].includes(req.method)) {
   const csrf = req.get('x-csrf-token');
   if (!csrf || !safeEqual(hash(csrf), session.csrfHash)) throw new ForbiddenException('Token CSRF inválido.');
   if (req.get('origin') !== process.env.WEB_ORIGIN) throw new ForbiddenException('Origem inválida.');
  }
  const privileged=this.reflector.getAllAndOverride<boolean>('privileged',[context.getHandler(),context.getClass()]);
  if(privileged && (!session.mfaVerifiedAt || !session.stepUpAt || session.stepUpAt.getTime()<Date.now()-5*60_000)) throw new ForbiddenException('Segundo fator e reautenticação recente obrigatórios.');
  const superadmin=this.reflector.getAllAndOverride<boolean>('superadmin',[context.getHandler(),context.getClass()]);
  if(superadmin && !session.user.roles.some(r=>r.role.active&&r.role.protected&&r.role.code==='SUPERADMIN'))throw new ForbiddenException('Perfil SuperAdmin protegido obrigatório.');
  if (!(policy.codes || []).every(code => permits(grants, code))) throw new ForbiddenException('Permissão insuficiente.');
  const municipal = this.reflector.getAllAndOverride<boolean>('municipal', [context.getHandler(), context.getClass()]);
  if (municipal && !(policy.codes || []).every(code => grants.some(g => g.code === code && g.scope === 'MUNICIPAL'))) throw new ForbiddenException('Escopo municipal obrigatório para esta administração.');
  if (session.lastSeenAt.getTime() < Date.now() - 60000) await this.db.authSession.updateMany({ where: { id: session.id, revokedAt: null }, data: { lastSeenAt: new Date() } });
  return true;
 }
}
