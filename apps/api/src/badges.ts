import { BadRequestException, Body, ConflictException, Controller, Get, Post, Param, ParseUUIDPipe, Query, Req, UnprocessableEntityException } from '@nestjs/common';
import { IsBoolean, IsInt, IsString, IsUUID, Max, Min, MinLength, MaxLength } from 'class-validator';
import { BadgeStatus, Prisma } from '@prisma/client';
import { Database } from './database';
import { AuthRequest, hash, InternalOnly, MunicipalOnly, Privileged, Require } from './security';
import { audit, auditPrivateReason, checkedActor, PageQuery } from './business-common';
import { municipalDate } from './dates';
import { encrypt } from './crypto';
class CreateBadge { @IsUUID('4') cardId!: string; }
class BadgeReason { @IsString() @MinLength(10) @MaxLength(1000) reason!: string; }
class DeliverBadge extends BadgeReason { @IsUUID('4') receiptFileId!: string; }
class BadgePolicy { @IsBoolean() approved!: boolean; @IsInt() @Min(1) @Max(100000) maxQuantity!: number; @IsBoolean() allowSecondCopy!: boolean; }
const badgeSummary = { id: true, cardId: true, status: true, requestedAt: true, deliveredAt: true } as const;
@InternalOnly() @MunicipalOnly() @Privileged() @Controller('admin/badges')
export class BadgesController {
  constructor(private db: Database) {}
  @Require('badges.list') @Get() list(@Query() page: PageQuery) { return this.db.badge.findMany({ take: page.limit, skip: (page.page-1)*page.limit, orderBy: { requestedAt: 'desc' }, select: badgeSummary }); }
  @Require('settings.view') @Get('policy') async policy() { return (await this.db.setting.findUnique({ where: { key: 'badges.policy' }, select: { value: true } }))?.value || { approved: false }; }
  @Require('settings.edit') @Post('policy') async savePolicy(@Req() req: AuthRequest, @Body() dto: BadgePolicy) {
    return this.db.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(730103)`; const actor = await checkedActor(tx, req.actor!);
      if (dto.maxQuantity < await tx.badge.count({ where: { status: { not: 'CANCELLED' } } })) throw new ConflictException('Limite menor que o quantitativo já reservado ou entregue.');
      const value = { approved: dto.approved, maxQuantity: dto.maxQuantity, allowSecondCopy: dto.allowSecondCopy };
      const policy = await tx.setting.upsert({ where: { key: 'badges.policy' }, create: { key: 'badges.policy', value, updatedBy: actor.id }, update: { value, updatedBy: actor.id } });
      await audit(tx, actor, 'settings.edit', 'Setting', policy.id, req.requestId, 'Configuração autorizada do quantitativo de crachás'); return value;
    });
  }
  @Require('badges.create') @Post() create(@Req() req: AuthRequest, @Body() dto: CreateBadge) {
    return this.command(req, 'badges.create', dto.cardId, dto, async (tx, actorId) => {
      const config = await tx.setting.findUnique({ where: { key: 'badges.policy' } });
      const policy = config?.value as unknown as BadgePolicy;
      if (!policy?.approved || !Number.isInteger(policy.maxQuantity) || policy.maxQuantity < 1 || typeof policy.allowSecondCopy !== 'boolean') throw new UnprocessableEntityException('Configure a política de crachás homologada pelo Município.');
      await tx.$queryRaw`SELECT id FROM cards WHERE id=${dto.cardId}::uuid FOR SHARE`;
      const card = await tx.card.findFirst({ where: { id: dto.cardId, status: 'ACTIVE', validUntil: { gte: new Date(municipalDate()) } } });
      if (!card) throw new UnprocessableEntityException('Carteira vigente não encontrada.');
      if (await tx.badge.count({ where: { cardId: card.id, status: { in: policy.allowSecondCopy ? ['REQUESTED','IN_PRODUCTION','READY'] : ['REQUESTED','IN_PRODUCTION','READY','DELIVERED'] } } })) throw new ConflictException('Já existe crachá para esta carteira.');
      if (await tx.badge.count({ where: { status: { not: 'CANCELLED' } } }) >= policy.maxQuantity) throw new ConflictException('Quantitativo autorizado esgotado.');
      return tx.badge.create({ data: { cardId: card.id, requestedBy: actorId }, select: badgeSummary });
    });
  }
  @Require('badges.produce') @Post(':id/produce') produce(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: BadgeReason) { return this.transition(req, id, 'badges.produce', 'REQUESTED', 'IN_PRODUCTION', dto); }
  @Require('badges.mark_ready') @Post(':id/ready') ready(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: BadgeReason) { return this.transition(req, id, 'badges.mark_ready', 'IN_PRODUCTION', 'READY', dto); }
  @Require('badges.deliver') @Post(':id/deliver') deliver(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: DeliverBadge) { return this.transition(req, id, 'badges.deliver', 'READY', 'DELIVERED', dto); }
  @Require('badges.cancel') @Post(':id/cancel') cancel(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: BadgeReason) {
    return this.command(req, 'badges.cancel', id, dto, async tx => {
      const badge = await tx.badge.findUniqueOrThrow({ where: { id } });
      if (['CANCELLED','DELIVERED'].includes(badge.status)) throw new ConflictException('Entrega registrada ou cancelamento já concluído.');
      return tx.badge.update({ where: { id }, data: { status: 'CANCELLED', cancellationReason: encrypt(dto.reason, `badge:${id}:cancellation`) }, select: badgeSummary });
    });
  }
  private transition(req: AuthRequest, id: string, action: string, from: BadgeStatus, to: BadgeStatus, dto: BadgeReason | DeliverBadge) {
    return this.command(req, action, id, dto, async (tx, actorId) => {
      const badge = await tx.badge.findFirst({ where: { id, status: from }, include: { card: true } });
      if (!badge || badge.card.status !== 'ACTIVE') throw new ConflictException('Crachá ou carteira fora da etapa permitida.');
      await tx.$queryRaw`SELECT id FROM cards WHERE id=${badge.cardId}::uuid FOR SHARE`;
      if (!await tx.card.count({ where: { id: badge.cardId, status: 'ACTIVE', validUntil: { gte: new Date(municipalDate()) } } })) throw new ConflictException('Carteira fora da validade.');
      let receiptFileId: string | undefined;
      if (to === 'DELIVERED') {
        receiptFileId = (dto as DeliverBadge).receiptFileId;
        if (!await tx.file.count({ where: { id: receiptFileId, scanStatus: 'CLEAN', uploadedBy: actorId } })) throw new UnprocessableEntityException('Envie um comprovante de entrega e aguarde a verificação.');
      }
      const result = await tx.badge.update({ where: { id }, data: { status: to, ...(to === 'DELIVERED' ? { deliveredBy: actorId, deliveredAt: new Date(), receiptFileId } : {}) }, select: badgeSummary });
      if (to === 'READY' || to === 'DELIVERED') {
        const app = await tx.application.findUniqueOrThrow({ where: { id: badge.card.applicationId } });
        await tx.notification.create({ data: { userId: app.requesterId, applicationId: app.id, type: 'BADGE_' + to, title: 'Atualização do atendimento', body: 'Consulte a situação do seu crachá na área de acompanhamento.' } });
      }
      return result;
    });
  }
  private command(req: AuthRequest, action: string, entityId: string, input: object, execute: (tx: Prisma.TransactionClient, actorId: string) => Promise<any>) {
    const key = req.get('Idempotency-Key'); if (!key || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(key)) throw new BadRequestException('Informe uma chave UUID para esta operação.');
    return this.db.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(730103)`; const actor = await checkedActor(tx, req.actor!);
      const compound = { userId: actor.id, action, entityId, key }, bodyHash = hash(JSON.stringify(input));
      const prior = await tx.commandReceipt.findUnique({ where: { userId_action_entityId_key: compound } });
      if (prior) { if (prior.bodyHash !== bodyHash) throw new ConflictException('Chave já usada com outros dados.'); return prior.result; }
      const result = await execute(tx, actor.id);
      await tx.commandReceipt.create({ data: { ...compound, bodyHash, result: JSON.parse(JSON.stringify(result)) } });
      if ('reason' in input) await auditPrivateReason(tx, actor, action, 'Badge', result.id, req.requestId, String(input.reason));
      else await audit(tx, actor, action, 'Badge', result.id, req.requestId, 'Solicitação autorizada de crachá');
      return result;
    });
  }
}
