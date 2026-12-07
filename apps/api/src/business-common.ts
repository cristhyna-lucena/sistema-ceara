import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { Actor } from './security';
import { Grant, Scope } from './catalog';
import { randomUUID } from 'node:crypto';
import { encrypt } from './crypto';

export class PageQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
}
export class VersionDto {
  @IsInt() @Min(1) version!: number;
}
export function scopes(actor: Actor, action: string): Scope[] {
  return [...new Set(actor.grants.filter(g => g.code === action).map(g => g.scope))];
}
export function requireScope(actor: Actor, action: string, scope: Scope) {
  if (!scopes(actor, action).includes(scope)) throw new ForbiddenException('Ação fora do escopo autorizado.');
}
export async function checkedActor(tx: Prisma.TransactionClient, actor: Actor): Promise<Actor> {
  // Trava compartilhada impede alterações da conta durante o ato administrativo.
  await tx.$queryRaw`SELECT id FROM users WHERE id = ${actor.id}::uuid FOR SHARE`;
  const session = await tx.authSession.findUnique({ where: { id: actor.sessionId }, include: { user: {
    include: { roles: { where: { revokedAt: null }, include: { role: { include: { permissions: { include: { permission: true } } } } } } }
  } } });
  if (!session || session.revokedAt || session.expiresAt <= new Date() || (session.audience === 'MOBILE' && (!session.accessExpiresAt || session.accessExpiresAt <= new Date() || session.user.context !== 'CITIZEN' || !session.user.emailVerifiedAt)) || !session.user.active || session.authzVersion !== session.user.authzVersion || actor.authzVersion !== session.user.authzVersion) throw new UnauthorizedException();
  const grants: Grant[] = session.user.roles.filter(r => r.role.active).flatMap(r => r.role.permissions.map(p => ({ code: p.permission.code, scope: p.scope }))).filter(p => session.user.context !== 'CITIZEN' || p.scope === 'OWN');
  return { ...actor, grants, context: session.user.context, emailVerified: !!session.user.emailVerifiedAt };
}
export function audit(tx: Prisma.TransactionClient, actor: Actor, action: string, entityType: string, entityId: string, correlationId: string, purpose = 'Execução do fluxo autorizado') {
  return tx.auditEvent.create({ data: { actorId: actor.id, effectiveUserId: actor.id, action, entityType, entityId, result: 'SUCCESS', correlationId, metadata: { purpose } } });
}
export function auditPrivateReason(tx: Prisma.TransactionClient, actor: Actor, action: string, entityType: string, entityId: string, correlationId: string, reason: string) {
  const id = randomUUID();
  return tx.auditEvent.create({ data: { id, actorId: actor.id, effectiveUserId: actor.id, action, entityType, entityId, result: 'SUCCESS', correlationId, metadata: { reasonEncrypted: encrypt(reason, `audit:${id}:reason`) } } });
}
export async function currentLegal(tx: Pick<Prisma.TransactionClient, 'legalVersion'>) {
  const versions = await tx.legalVersion.findMany({ where: { publishedAt: { lte: new Date() } }, orderBy: { version: 'desc' } });
  return ['TERMS', 'PRIVACY'].map(kind => versions.find(v => v.kind === kind)).filter((v): v is NonNullable<typeof v> => !!v);
}
