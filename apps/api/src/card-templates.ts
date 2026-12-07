import { Body, Controller, Get,NotFoundException, Post, Req, Param, ParseUUIDPipe, UnprocessableEntityException, ConflictException } from '@nestjs/common';
import { IsObject, IsOptional, IsUUID } from 'class-validator';
import { Database } from './database';
import { AuthRequest, InternalOnly, MunicipalOnly, Privileged, Require } from './security';
import { audit, checkedActor,requireScope, scopes } from './business-common';
import { validateLayout } from './card-renderer';
import { Prisma } from '@prisma/client';
class TemplateDto { @IsObject() layout!: object; @IsOptional() @IsUUID('4') assetFileId?: string; }
@Controller('admin/card-templates') @InternalOnly() @MunicipalOnly() @Privileged()
export class CardTemplatesController {
  constructor(private db: Database) {}
  @Require('card_templates.list') @Get() list() { return this.db.cardTemplate.findMany({ orderBy: { version: 'desc' }, take: 100 }); }
  @Require('card_templates.create') @Post() async create(@Req() req: AuthRequest, @Body() dto: TemplateDto) {
    try { validateLayout(dto.layout); } catch { throw new UnprocessableEntityException('Revise dimensões, campos, foto e QR do modelo.'); }
    return this.db.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(730102)`;
      const actor = await checkedActor(tx, req.actor!);requireScope(actor,'card_templates.create','MUNICIPAL');
      if (dto.assetFileId && !await tx.file.count({ where: { id: dto.assetFileId, scanStatus: 'CLEAN', mime: { in: ['image/png','image/jpeg'] }, ...(!scopes(actor, 'files.view_sensitive').includes('MUNICIPAL') ? { uploadedBy: actor.id } : {}) } })) throw new UnprocessableEntityException('A arte precisa estar conferida e acessível ao operador.');
      const version = (await tx.cardTemplate.aggregate({ _max: { version: true } }))._max.version || 0;
      const template = await tx.cardTemplate.create({ data: { version: version + 1, layout: dto.layout as Prisma.InputJsonObject, assetFileId: dto.assetFileId } });
      await audit(tx, actor, 'card_templates.create', 'CardTemplate', template.id, req.requestId);
      return template;
    });
  }
  @Require('card_templates.publish') @Post(':id/publish') async publish(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!);requireScope(actor,'card_templates.publish','MUNICIPAL');
      await tx.$queryRaw`SELECT id FROM card_templates WHERE id=${id}::uuid FOR UPDATE`;
      const template = await tx.cardTemplate.findUnique({ where: { id }, include: { asset: true } });
      if(!template)throw new NotFoundException();
      if (template.active) throw new ConflictException('Modelo já publicado.');
      try { validateLayout(template.layout); } catch { throw new UnprocessableEntityException('Modelo inválido.'); }
      if (template.assetFileId && template.asset?.scanStatus !== 'CLEAN') throw new UnprocessableEntityException('Arte ainda não conferida.');
      const result = await tx.cardTemplate.update({ where: { id }, data: { active: true } });
      await audit(tx, actor, 'card_templates.publish', 'CardTemplate', id, req.requestId, 'Publicação técnica do modelo validado pelo operador autorizado');
      return result;
    });
  }
}
