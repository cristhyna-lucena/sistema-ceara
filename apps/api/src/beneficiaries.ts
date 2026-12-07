import { BadRequestException, Body, ConflictException, Controller, Get, Injectable, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Query, Req, UnprocessableEntityException } from '@nestjs/common';
import { PartialType } from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import { randomUUID } from 'node:crypto';
import { Database } from './database';
import { Actor, AuthRequest, InternalOnly, Privileged, Require } from './security';
import { audit, checkedActor, PageQuery, requireScope, scopes } from './business-common';
import { decrypt, encrypt, lookup } from './crypto';
import type { CreateBeneficiaryInput } from '@ciptea/contracts';

class AddressDto {
  @IsOptional() @IsString() @MaxLength(160) street?: string;
  @IsOptional() @IsString() @MaxLength(30) number?: string;
  @IsOptional() @IsString() @MaxLength(100) district?: string;
  @IsOptional() @IsString() @MaxLength(100) city?: string;
  @IsOptional() @Matches(/^[A-Z]{2}$/) state?: string;
  @IsOptional() @Matches(/^\d{8}$/) postalCode?: string;
  @IsOptional() @IsString() @MaxLength(160) complement?: string;
}
export class PersonDto {
  @IsString() @MinLength(2) @MaxLength(160) fullName!: string;
  @IsOptional() @IsString() @MaxLength(160) socialName?: string;
  @IsDateString({ strict: true }) @Matches(/^\d{4}-\d{2}-\d{2}$/) birthDate!: string;
  @IsOptional() @Matches(/^\d{11}$/) cpf?: string;
  @IsOptional() @ValidateNested() @Type(() => AddressDto) address?: AddressDto;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
}
class CreateBeneficiaryDto extends PersonDto implements CreateBeneficiaryInput {
  @IsIn(['SELF', 'RESPONSIBLE']) kind!: 'SELF' | 'RESPONSIBLE';
  @IsOptional() @IsUUID('4') evidenceFileId?: string;
}
class EditBeneficiaryDto extends PartialType(PersonDto, { skipNullProperties: false }) { @IsInt() @Min(1) version!: number; }
class LinkDto {
  @IsIn(['SELF', 'RESPONSIBLE']) kind!: 'SELF' | 'RESPONSIBLE';
  @IsUUID('4') evidenceFileId!: string;
}
class LinkDecisionDto {
 @IsString() @MinLength(10) @MaxLength(2000) reason!: string;
 @IsOptional() @IsUUID('4') evidenceFileId?:string;
 @IsOptional() @IsIn(['SELF','RESPONSIBLE']) kind?:'SELF'|'RESPONSIBLE';
}
class DetailQuery { @IsOptional() @IsString() @MinLength(10) @MaxLength(250) purpose?: string; }
export function beneficiaryWhere(actor: Actor, action: string, provisional = false): Prisma.BeneficiaryWhereInput {
  const allowed = scopes(actor, action); const conditions: Prisma.BeneficiaryWhereInput[] = [];
  if (allowed.includes('MUNICIPAL')) return { archivedAt: null };
  if (allowed.includes('ASSIGNED')) conditions.push({ applications: { some: { assignedTo: actor.id } } });
  if (allowed.includes('OWN')) {
    conditions.push({ links: { some: { userId: actor.id, status: 'VERIFIED' } } });
    if (provisional) conditions.push({ createdBy: actor.id, AND: [{ links: { some: { userId: actor.id, status: 'PENDING' } } }, { links: { none: { status: 'VERIFIED' } } }] });
  }
  return { archivedAt: null, OR: conditions };
}
export function decodePerson(row: { id: string; fullNameEncrypted: string; socialNameEncrypted: string | null; birthDateEncrypted: string; cpfEncrypted: string | null; addressEncrypted: string | null; contactEncrypted: string | null }) {
  const value = (cipher: string | null, field: string) => cipher ? decrypt(cipher, `beneficiary:${row.id}:${field}`) : null;
  return { fullName: value(row.fullNameEncrypted, 'name'), socialName: value(row.socialNameEncrypted, 'social'), birthDate: value(row.birthDateEncrypted, 'birth'), cpf: value(row.cpfEncrypted, 'cpf'), address: row.addressEncrypted ? JSON.parse(value(row.addressEncrypted, 'address')!) : null, phone: value(row.contactEncrypted, 'phone') };
}
function encodedPerson(id: string, dto: Partial<PersonDto>) {
  const enc = (value: string, field: string) => encrypt(value, `beneficiary:${id}:${field}`);
  const data: Record<string, any> = {};
  if (dto.fullName !== undefined) { if (dto.fullName.trim().length < 2) throw new BadRequestException('Informe o nome completo.'); data.fullNameEncrypted = enc(dto.fullName.trim(), 'name'); }
  if (dto.socialName != null) data.socialNameEncrypted = enc(dto.socialName.trim(), 'social');
  if (dto.birthDate !== undefined) {
    if (new Date(dto.birthDate).toISOString().slice(0, 10) !== dto.birthDate || dto.birthDate > new Date().toISOString().slice(0, 10)) throw new BadRequestException('Data de nascimento inválida.');
    data.birthDateEncrypted = enc(dto.birthDate, 'birth');
  }
  if (dto.cpf != null) { data.cpfEncrypted = enc(dto.cpf, 'cpf'); data.cpfHash = lookup(dto.cpf, 'cpf'); }
  if (dto.address != null) data.addressEncrypted = enc(JSON.stringify(dto.address), 'address');
  if (dto.phone != null) data.contactEncrypted = enc(dto.phone, 'phone');
  return data;
}
async function checkEvidence(tx: Prisma.TransactionClient, id: string | undefined, owner: string, requireClean = false) {
  if (!id) return;
  await tx.$queryRaw`SELECT id FROM files WHERE id=${id}::uuid FOR SHARE`;
  if (!await tx.file.findFirst({ where: { id, uploadedBy: owner, scanStatus: requireClean ? 'CLEAN' : { in: ['CLEAN', 'QUARANTINED'] } } })) throw new UnprocessableEntityException('Comprovante indisponível ou ainda não conferido.');
}
@Injectable()
export class BeneficiariesService {
  constructor(private db: Database) {}
  async list(actor: Actor, page: PageQuery) {
    const rows = await this.db.beneficiary.findMany({ where: beneficiaryWhere(actor, 'beneficiaries.list', true), skip: (page.page - 1) * page.limit, take: page.limit, orderBy: { createdAt: 'desc' }, include: { links: { where: { userId: actor.id }, select: { status: true, kind: true } } } });
    return rows.map(row => {
      const name = decrypt(row.fullNameEncrypted, `beneficiary:${row.id}:name`);
      const ownSensitive = actor.context === 'CITIZEN' && actor.grants.some(g => g.code === 'beneficiaries.view_sensitive' && g.scope === 'OWN');
      return { id: row.id, displayName: ownSensitive ? name : name.split(' ')[0] + (name.includes(' ') ? ' …' : ''), version: row.version, links: row.links, createdAt: row.createdAt };
    });
  }
  async detail(req: AuthRequest, id: string, purpose?: string) {
    return this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!);
      const row = await tx.beneficiary.findFirst({ where: { id, AND: beneficiaryWhere(actor, 'beneficiaries.view', true) } });
      if (!row) throw new NotFoundException();
      const sensitive = await tx.beneficiary.count({ where: { id, AND: beneficiaryWhere(actor, 'beneficiaries.view_sensitive', true) } });
      if (!sensitive) return { id: row.id, version: row.version, sensitiveDataAvailable: false };
      if (actor.context === 'INTERNAL' && !purpose) throw new UnprocessableEntityException('Informe a finalidade do acesso aos dados pessoais.');
      await audit(tx, actor, 'beneficiaries.view_sensitive', 'Beneficiary', id, req.requestId, actor.context === 'CITIZEN' ? 'Consulta do titular ou responsável autorizado' : purpose!);
      const links = await tx.beneficiaryLink.findMany({ where: { beneficiaryId: id, userId: actor.id }, select: { id: true, status: true, kind: true, evidenceFileId: true } });
      return { id: row.id, version: row.version, links, ...decodePerson(row) };
    });
  }
  async create(req: AuthRequest, dto: CreateBeneficiaryDto) {
    const id = randomUUID(); const data = encodedPerson(id, dto);
    const key=req.get('idempotency-key');
    if(key&&!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key))throw new BadRequestException('Idempotency-Key deve ser um UUID v4.');
    const bodyHash=lookup(JSON.stringify({fullName:dto.fullName.trim(),birthDate:dto.birthDate,kind:dto.kind,socialName:dto.socialName?.trim()??null,cpf:dto.cpf??null,phone:dto.phone??null,evidenceFileId:dto.evidenceFileId??null,address:dto.address?Object.fromEntries(Object.entries(dto.address).sort(([a],[b])=>a.localeCompare(b))):null}),'beneficiary-create');
    return this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!);
      if (!scopes(actor, 'beneficiaries.create').some(s => s === 'OWN' || s === 'MUNICIPAL')) throw new NotFoundException();
      if(key){
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${actor.id+':beneficiaries.create:'+key},0))`;
        const previous=await tx.commandReceipt.findUnique({where:{userId_action_entityId_key:{userId:actor.id,action:'beneficiaries.create',entityId:key,key}}});
        if(previous){if(previous.bodyHash!==bodyHash)throw new ConflictException('Este envio já foi usado com outros dados.');return previous.result;}
      }
      await checkEvidence(tx, dto.evidenceFileId, actor.id);
      await tx.beneficiary.create({ data: { id, createdBy: actor.id, ...data } as Prisma.BeneficiaryUncheckedCreateInput });
      const link = await tx.beneficiaryLink.create({ data: { beneficiaryId: id, userId: actor.id, kind: dto.kind, evidenceFileId: dto.evidenceFileId } });
      await audit(tx, actor, 'beneficiaries.create', 'Beneficiary', id, req.requestId);
      const result={ id, version: 1, linkId: link.id, linkStatus: link.status };
      if(key)await tx.commandReceipt.create({data:{userId:actor.id,action:'beneficiaries.create',entityId:key,key,bodyHash,result}});
      return result;
    });
  }
  async edit(req: AuthRequest, id: string, dto: EditBeneficiaryDto) {
    const data = encodedPerson(id, dto);
    return this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!);
      await tx.$queryRaw`SELECT id FROM beneficiaries WHERE id=${id}::uuid FOR UPDATE`;
      const row = await tx.beneficiary.findFirst({ where: { id, AND: beneficiaryWhere(actor, 'beneficiaries.edit', true) } });
      if (!row) throw new NotFoundException();
      if (row.version !== dto.version) throw new ConflictException('Cadastro atualizado por outra operação.');
      const verified = await tx.beneficiaryLink.count({ where: { beneficiaryId: id, status: 'VERIFIED' } });
      if (verified) {
        const previous = decodePerson(row);
        if ((dto.fullName != null && dto.fullName.trim() !== previous.fullName) || (dto.birthDate != null && dto.birthDate !== previous.birthDate) || (dto.cpf != null && dto.cpf !== previous.cpf)) throw new UnprocessableEntityException('Correção de identidade verificada exige procedimento municipal de nova conferência, ainda pendente de definição.');
      }
      await tx.beneficiary.update({ where: { id }, data: { ...data, version: { increment: 1 } } });
      await audit(tx, actor, 'beneficiaries.edit', 'Beneficiary', id, req.requestId);
      return { id, version: dto.version + 1 };
    });
  }
  async link(req: AuthRequest, id: string, dto: LinkDto) {
    return this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!);
      if (!scopes(actor, 'links.create').some(s => s === 'OWN' || s === 'MUNICIPAL')) throw new NotFoundException();
      if (!await tx.beneficiary.findFirst({ where: { id, archivedAt: null }, select: { id: true } })) throw new NotFoundException();
      await checkEvidence(tx, dto.evidenceFileId, actor.id);
      await tx.$queryRaw`SELECT id FROM beneficiary_links WHERE beneficiary_id=${id}::uuid AND user_id=${actor.id}::uuid FOR UPDATE`;
      const existing = await tx.beneficiaryLink.findUnique({ where: { beneficiaryId_userId: { beneficiaryId: id, userId: actor.id } } });
      if (existing && existing.status !== 'PENDING') throw new ConflictException('Este vínculo exige atendimento da equipe responsável.');
      const link = existing ? await tx.beneficiaryLink.update({ where: { id: existing.id }, data: { kind: dto.kind, evidenceFileId: dto.evidenceFileId } }) : await tx.beneficiaryLink.create({ data: { beneficiaryId: id, userId: actor.id, kind: dto.kind, evidenceFileId: dto.evidenceFileId } });
      await audit(tx, actor, 'links.create', 'BeneficiaryLink', link.id, req.requestId);
      return { id: link.id, status: link.status };
    });
  }
  async decideLink(req: AuthRequest, id: string, dto: LinkDecisionDto, action: 'verify' | 'reject' | 'revoke') {
    if(dto.reason.trim().length<10)throw new UnprocessableEntityException('Informe uma justificativa com pelo menos 10 caracteres.');
    return this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!); requireScope(actor, `links.${action}`, 'MUNICIPAL');
      await tx.$queryRaw`SELECT id FROM beneficiary_links WHERE id=${id}::uuid FOR UPDATE`;
      const link = await tx.beneficiaryLink.findFirst({ where: { id,beneficiary:{archivedAt:null} } });
      if(!link)throw new NotFoundException();
      if (action === 'revoke' ? link.status !== 'VERIFIED' : link.status !== 'PENDING') throw new ConflictException('Vínculo não permite esta transição.');
      if (action === 'verify') {
        if (link.userId === actor.id) throw new UnprocessableEntityException('A verificação do próprio vínculo exige outro operador autorizado.');
        if (!link.evidenceFileId) throw new UnprocessableEntityException('Comprovação de identidade e vínculo necessária.');
        await checkEvidence(tx, link.evidenceFileId, link.userId, true);
        if(dto.evidenceFileId!==link.evidenceFileId||dto.kind!==link.kind)throw new ConflictException('Comprovante ou tipo de vínculo atualizado. Consulte e confira novamente antes de verificar.');
      }
      const status = action === 'verify' ? 'VERIFIED' : action === 'reject' ? 'REJECTED' : 'REVOKED';
      await tx.beneficiaryLink.update({ where: { id }, data: { status, verifiedBy: actor.id, verifiedAt: action === 'verify' ? new Date() : link.verifiedAt, decisionReasonEncrypted: encrypt(dto.reason, `link:${id}:decision`), revokedAt: action === 'revoke' ? new Date() : null } });
      await tx.auditEvent.create({ data: { actorId: actor.id, action: `links.${action}`, entityType: 'BeneficiaryLink', entityId: id, result: 'SUCCESS', correlationId: req.requestId, metadata: { fromStatus: link.status, toStatus: status } } });
      await tx.notification.create({data:{userId:link.userId,type:'LINK_'+status,title:'Atualização no vínculo do beneficiário',body:'Consulte os dados do beneficiário na sua conta ou procure a equipe de atendimento.'}});
      return { id, status };
    });
  }
}
@Controller()
export class BeneficiariesController {
  constructor(private service: BeneficiariesService) {}
  @Require('beneficiaries.list') @Get('beneficiaries') list(@Req() req: AuthRequest, @Query() page: PageQuery) { return this.service.list(req.actor!, page); }
  @Require('beneficiaries.view') @Get('beneficiaries/:id') detail(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Query() query: DetailQuery) { return this.service.detail(req, id, query.purpose); }
  @Require('beneficiaries.create') @Post('beneficiaries') create(@Req() req: AuthRequest, @Body() dto: CreateBeneficiaryDto) { return this.service.create(req, dto); }
  @Require('beneficiaries.edit') @Patch('beneficiaries/:id') edit(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: EditBeneficiaryDto) { return this.service.edit(req, id, dto); }
  @Require('links.create') @Post('beneficiaries/:id/links') link(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: LinkDto) { return this.service.link(req, id, dto); }
  @InternalOnly() @Privileged() @Require('links.verify') @Post('admin/links/:id/verify') verify(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: LinkDecisionDto) { return this.service.decideLink(req, id, dto, 'verify'); }
  @InternalOnly() @Privileged() @Require('links.reject') @Post('admin/links/:id/reject') reject(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: LinkDecisionDto) { return this.service.decideLink(req, id, dto, 'reject'); }
  @InternalOnly() @Privileged() @Require('links.revoke') @Post('admin/links/:id/revoke') revoke(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: LinkDecisionDto) { return this.service.decideLink(req, id, dto, 'revoke'); }
}
