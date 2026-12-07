import {lifecyclePolicy,lifecycleSource} from './card-lifecycle';
import { BadRequestException, Body, ConflictException, Controller, Get, Injectable, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Query, Req, UnprocessableEntityException } from '@nestjs/common';
import { ApplicationStatus, Prisma } from '@prisma/client';
import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsInt, IsOptional, IsString, IsUUID, Matches, MaxLength, Min, MinLength } from 'class-validator';
import { randomUUID } from 'node:crypto';
import { Database } from './database';
import { Actor, AuthRequest, hash, InternalOnly, Privileged, Require, token } from './security';
import { audit, checkedActor, currentLegal, PageQuery, scopes, VersionDto } from './business-common';
import { beneficiaryWhere, decodePerson } from './beneficiaries';
import { decrypt, encrypt, lookup } from './crypto';
import { MunicipalPolicyService } from './municipal-policy';
import { enqueueEmail } from './mail';

class CreateApplicationDto { @IsUUID('4') beneficiaryId!: string; }
class RefreshDraftDto extends VersionDto { @IsInt() @Min(1) beneficiaryVersion!: number; }
class AttachDto extends VersionDto { @IsUUID('4') documentTypeId!: string; @IsUUID('4') fileId!: string; }
class RejectDto extends VersionDto { @IsString() @MinLength(5) @MaxLength(3000) reason!: string; }
class ComplementDto extends VersionDto {
  @IsString() @MinLength(5) @MaxLength(3000) instructions!: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(50) @ArrayUnique() @Matches(/^[a-zA-Z0-9_.-]{1,100}$/, { each: true }) items!: string[];
}
class RespondDto extends VersionDto { @IsString() @MinLength(1) @MaxLength(3000) response!: string; }
class DetailQuery { @IsOptional() @IsString() @MinLength(10) @MaxLength(250) purpose?: string; }
export function applicationWhere(actor: Actor, action: string): Prisma.ApplicationWhereInput {
  const allowed = scopes(actor, action); const OR: Prisma.ApplicationWhereInput[] = [];
  if (allowed.includes('MUNICIPAL')) return {};
  if (allowed.includes('ASSIGNED')) OR.push({ assignedTo: actor.id });
  if (allowed.includes('OWN')) {
    OR.push({ beneficiary: { archivedAt: null, links: { some: { userId: actor.id, status: 'VERIFIED' } } } });
    OR.push({ requesterId: actor.id, status: 'DRAFT', beneficiary: { createdBy: actor.id, archivedAt: null, AND: [{ links: { some: { userId: actor.id, status: 'PENDING' } } }, { links: { none: { status: 'VERIFIED' } } }] } });
  }
  return { OR };
}
const summary = { requestKind:true,sourceCardId:true,id: true, beneficiaryId: true, protocol: true, status: true, version: true, submissionNumber: true, submittedAt: true, assignedTo: true, createdAt: true } as const;
function conflict(): never { throw new ConflictException('Pedido alterado ou transição indisponível. Atualize a página.'); }
@Injectable()
export class ApplicationsService {
  constructor(private db: Database, private policy: MunicipalPolicyService) {}
  async list(actor: Actor, page: PageQuery) {
    return this.db.application.findMany({ where: applicationWhere(actor, 'applications.list'), skip: (page.page - 1) * page.limit, take: page.limit, orderBy: [{ submittedAt: 'asc' }, { createdAt: 'asc' }], select: summary });
  }
  async detail(req: AuthRequest, id: string, purpose?: string) {
    return this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!);
      const app = await tx.application.findFirst({ where: { id, AND: applicationWhere(actor, 'applications.view') }, select: { ...summary, formSnapshotEncrypted: true, complements: { where: { status: 'OPEN' }, select: { id: true, instructionsEncrypted: true, items: true } } } });
      if (!app) throw new NotFoundException();
      const sensitive = await tx.beneficiary.count({ where: { id: app.beneficiaryId, AND: beneficiaryWhere(actor, 'beneficiaries.view_sensitive', app.status === 'DRAFT') } });
      const { formSnapshotEncrypted, complements, ...publicData } = app;
      if (!sensitive) return { ...publicData, sensitiveDataAvailable: false };
      if (actor.context === 'INTERNAL' && !purpose) throw new UnprocessableEntityException('Informe a finalidade da análise.');
      await audit(tx, actor, 'applications.view', 'Application', id, req.requestId, actor.context === 'CITIZEN' ? 'Acompanhamento de solicitação autorizada' : purpose!);
      const documents = await tx.$queryRaw<Array<{ documentTypeId: string; label: string; fileId: string; mime: string; scanStatus: string; sizeBytes: bigint }>>`SELECT DISTINCT ON (d.document_type_id) d.document_type_id AS "documentTypeId", t.label, d.file_id AS "fileId", f.mime, f.scan_status AS "scanStatus", f.size_bytes AS "sizeBytes" FROM application_documents d JOIN files f ON f.id=d.file_id JOIN document_types t ON t.id=d.document_type_id WHERE d.application_id=${id}::uuid ORDER BY d.document_type_id,d.version DESC`;
      return { ...publicData, documents: documents.map(d => ({ ...d, sizeBytes: Number(d.sizeBytes) })), form: formSnapshotEncrypted ? JSON.parse(decrypt(formSnapshotEncrypted, `application:${id}:form`)) : null, complements: complements.map(c => ({ id: c.id, instructions: decrypt(c.instructionsEncrypted, `application:${id}:complement`), items: c.items })) };
    });
  }
  async create(req: AuthRequest, dto: CreateApplicationDto) {
    const key=req.get('idempotency-key');
    if(key&&!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key))throw new BadRequestException('Idempotency-Key deve ser UUID v4.');
    return this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!);
      const beneficiary = await tx.beneficiary.findFirst({ where: { id: dto.beneficiaryId, AND: beneficiaryWhere(actor, 'beneficiaries.view_sensitive', true) } });
      if (!beneficiary || !scopes(actor, 'applications.create').some(s => s === 'OWN' || s === 'MUNICIPAL')) throw new NotFoundException();
      if(key){await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${actor.id+':applications.create:'+key},0))`;const previous=await this.receipt(tx,actor,key,'applications.create',key,dto);if(previous)return previous;}
      const id = randomUUID();
      const app = await tx.application.create({ data: { id, beneficiaryId: beneficiary.id, requesterId: actor.id, formSnapshotEncrypted: encrypt(JSON.stringify(decodePerson(beneficiary)), `application:${id}:form`) }, select: summary });
      await this.event(tx, actor, id, 'applications.create', null, 'DRAFT'); await audit(tx, actor, 'applications.create', 'Application', id, req.requestId);
      if(key)await this.saveReceipt(tx,actor,key,'applications.create',key,dto,app);
      return app;
    });
  }
  async refresh(req: AuthRequest, id: string, dto: RefreshDraftDto) {
    return this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!); const app = await this.load(tx, actor, id, 'applications.edit');
      if (app.status !== 'DRAFT' || app.version !== dto.version) conflict();
      await tx.$queryRaw`SELECT id FROM beneficiaries WHERE id=${app.beneficiaryId}::uuid FOR SHARE`;
      const beneficiary = await tx.beneficiary.findFirst({ where: { id: app.beneficiaryId, AND: beneficiaryWhere(actor, 'beneficiaries.view_sensitive', true) } });
      if (!beneficiary) throw new NotFoundException(); if (beneficiary.version !== dto.beneficiaryVersion) conflict();
      const result = await tx.application.update({ where: { id }, data: { version: { increment: 1 }, formSnapshotEncrypted: encrypt(JSON.stringify(decodePerson(beneficiary)), `application:${id}:form`) }, select: summary });
      await audit(tx, actor, 'applications.edit', 'Application', id, req.requestId); return result;
    });
  }
  async attach(req: AuthRequest, id: string, dto: AttachDto) {
    return this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!); const app = await this.load(tx, actor, id, 'applications.edit');
      if (!['DRAFT', 'NEEDS_COMPLEMENT'].includes(app.status) || app.version !== dto.version) conflict();
      const type = await tx.documentType.findFirst({ where: { id: dto.documentTypeId, active: true } });
      const file = await tx.file.findFirst({ where: { id: dto.fileId, uploadedBy: actor.id, scanStatus: { in: ['CLEAN', 'QUARANTINED'] } } });
      if (!type || !file || !type.allowedMimes.includes(file.mime) || file.sizeBytes > type.maxBytes) throw new UnprocessableEntityException('Arquivo não autorizado, incompatível ou ainda não conferido.');
      const version = app.submissionNumber + 1;
      await tx.applicationDocument.upsert({ where: { applicationId_documentTypeId_version: { applicationId: id, documentTypeId: type.id, version } }, create: { applicationId: id, documentTypeId: type.id, fileId: file.id, version }, update: { fileId: file.id, reviewStatus: 'PENDING' } });
      const result = await tx.application.update({ where: { id }, data: { version: { increment: 1 } }, select: summary });
      await audit(tx, actor, 'files.upload', 'Application', id, req.requestId); return result;
    });
  }
  async submit(req: AuthRequest, id: string, dto: VersionDto | RespondDto, response = false) {
    const action = response ? 'applications.respond_complement' : 'applications.submit'; const key = this.key(req);
    return this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!); const app = await this.load(tx, actor, id, action);
      const saved = await this.receipt(tx, actor, id, action, key, dto); if (saved) return saved;
      if (app.version !== dto.version || app.status !== (response ? 'NEEDS_COMPLEMENT' : 'DRAFT')) conflict();
      if (!actor.emailVerified) throw new UnprocessableEntityException('Confirme seu e-mail antes de enviar.');
      const policy = await this.policy.load(tx);
      if(app.sourceCardId)await lifecycleSource(tx,app.sourceCardId,app.requestKind);
      await tx.$queryRaw`SELECT id FROM beneficiaries WHERE id=${app.beneficiaryId}::uuid FOR SHARE`;
      const beneficiary = await tx.beneficiary.findFirst({ where: { id: app.beneficiaryId, archivedAt: null, links: { some: { userId: actor.id, status: 'VERIFIED' } } } });
      if (!beneficiary) throw new UnprocessableEntityException('Identidade e vínculo precisam ser verificados.');
      const verifiedLinks = await tx.$queryRaw<Array<{ id: string }>>`SELECT id FROM beneficiary_links WHERE beneficiary_id=${app.beneficiaryId}::uuid AND user_id=${actor.id}::uuid AND status='VERIFIED' FOR SHARE`;
      if (!verifiedLinks.length) throw new UnprocessableEntityException('Vínculo indisponível.');
      const person = decodePerson(beneficiary);
      const required = [...policy.requiredFields, ...(policy.cpfRequired ? ['cpf'] : [])];
      if (required.some(field => { const value = (person as any)[field]; return !value || (typeof value === 'object' && !Object.keys(value).length); })) throw new UnprocessableEntityException('Preencha os campos exigidos pela regra municipal.');
      const legal = await currentLegal(tx);
      if (legal.length !== 2 || await tx.legalAcceptance.count({ where: { userId: actor.id, legalVersionId: { in: legal.map(v => v.id) } } }) !== 2) throw new UnprocessableEntityException('Confirme os termos e a privacidade vigentes.');
      const documentTypes = await tx.documentType.findMany({ where: { active: true } });
      const documents = await tx.applicationDocument.findMany({ where: { applicationId: id }, orderBy: { version: 'desc' }, include: { file: true } });
      const latest = new Map<string, typeof documents[number]>(); for (const document of documents) if (!latest.has(document.documentTypeId)) latest.set(document.documentTypeId, document);
      const requiredTypes = [...new Set([...documentTypes.filter(d => d.required).map(d => d.id), policy.photoDocumentTypeId])];
      if (requiredTypes.some(typeId => !latest.has(typeId)) || !documentTypes.some(t => t.id === policy.photoDocumentTypeId)) throw new UnprocessableEntityException('Anexe a foto e todos os documentos obrigatórios.');
      for (const [typeId, document] of latest) {
        const type = documentTypes.find(t => t.id === typeId);
        if (!type || document.file.scanStatus !== 'CLEAN' || !type.allowedMimes.includes(document.file.mime) || document.file.sizeBytes > type.maxBytes) throw new UnprocessableEntityException('Há documentos indisponíveis ou não conferidos.');
      }
      if (!latest.get(policy.photoDocumentTypeId)!.file.mime.startsWith('image/')) throw new UnprocessableEntityException('A foto deve ser uma imagem conferida.');
      const submissionNumber = app.submissionNumber + 1;
      for (const document of latest.values()) if (document.version !== submissionNumber) await tx.applicationDocument.create({ data: { applicationId: id, documentTypeId: document.documentTypeId, fileId: document.fileId, version: submissionNumber } });
      let protocol = app.protocol;
      if (!protocol) {
        const sequence = await tx.$queryRaw<Array<{ value: bigint }>>`SELECT nextval('application_protocol_seq') AS value`;
        const year = new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'America/Fortaleza' }).format(new Date());
        protocol = `IBI-${year}-${sequence[0].value.toString().padStart(6, '0')}`;
      }
      if (response) {
        const complement = await tx.complementRequest.findFirst({ where: { applicationId: id, status: 'OPEN' } });
        if (!complement) conflict();
        await tx.complementRequest.update({ where: { id: complement.id }, data: { status: 'ANSWERED', responseEncrypted: encrypt((dto as RespondDto).response, `application:${id}:response`), respondedAt: new Date() } });
      }
      const snapshot = { ...person,...(app.sourceCardId?{lifecyclePolicyHash:lookup(JSON.stringify(await lifecyclePolicy(tx)),'card-lifecycle-policy')}:{}), documents: [...latest.values()].map(d => ({ documentTypeId: d.documentTypeId, fileId: d.fileId })), policyReference: policy.reference, policyHash: lookup(JSON.stringify(policy), 'issuance-policy') };
      await tx.applicationVersion.create({ data: { applicationId: id, version: submissionNumber, snapshotEncrypted: encrypt(JSON.stringify(snapshot), `application:${id}:version:${submissionNumber}`) } });
      const result = await tx.application.update({ where: { id }, data: { protocol, status: 'SUBMITTED', assignedTo: null, version: { increment: 1 }, submissionNumber, submittedAt: new Date(), formSnapshotEncrypted: encrypt(JSON.stringify(person), `application:${id}:form`) }, select: summary });
      await this.event(tx, actor, id, action, app.status, 'SUBMITTED'); await audit(tx, actor, action, 'Application', id, req.requestId);
      await this.notify(tx, app.requesterId, id, 'SUBMITTED', 'Solicitação enviada');
      await this.saveReceipt(tx, actor, id, action, key, dto, result); return result;
    });
  }
  async assign(req: AuthRequest, id: string, dto: VersionDto) {
    return this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!);
      // A fila não atribuída requer alcance municipal; ASSIGNED não dá acesso a terceiros.
      if (!scopes(actor, 'applications.assign').includes('MUNICIPAL')) throw new NotFoundException();
      const app = await this.load(tx, actor, id, 'applications.assign');
      if (app.version !== dto.version || app.status !== 'SUBMITTED') conflict();
      const result = await tx.application.update({ where: { id }, data: { status: 'IN_REVIEW', assignedTo: actor.id, version: { increment: 1 } }, select: summary });
      await this.event(tx, actor, id, 'applications.assign', app.status, 'IN_REVIEW'); await audit(tx, actor, 'applications.assign', 'Application', id, req.requestId); return result;
    });
  }
  async decide(req: AuthRequest, id: string, dto: VersionDto | RejectDto | ComplementDto, decision: 'approve' | 'reject' | 'request_complement') {
    const action = `applications.${decision}`; const key = this.key(req);
    return this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!); const app = await this.load(tx, actor, id, action);
      const saved = await this.receipt(tx, actor, id, action, key, dto); if (saved) return saved;
      if (app.version !== dto.version || app.status !== 'IN_REVIEW' || app.assignedTo !== actor.id) conflict();
      const status = decision === 'approve' ? 'APPROVED' : decision === 'reject' ? 'REJECTED' : 'NEEDS_COMPLEMENT';
      let reason: string | undefined;
      if (decision === 'request_complement') {
        const details = dto as ComplementDto; reason = details.instructions;
        await tx.complementRequest.create({ data: { applicationId: id, reviewerId: actor.id, instructionsEncrypted: encrypt(details.instructions, `application:${id}:complement`), items: details.items } });
      }
      if (decision === 'reject') reason = (dto as RejectDto).reason;
      if (decision === 'approve') {
        const policy = await this.policy.load(tx);
        if (policy.separationOfDuties && app.requesterId === actor.id) throw new UnprocessableEntityException('A regra municipal exige outro aprovador.');
        const beneficiary = await tx.beneficiary.findFirst({ where: { id: app.beneficiaryId, archivedAt: null, links: { some: { userId: app.requesterId, status: 'VERIFIED' } } } });
        if (!beneficiary) throw new UnprocessableEntityException('Vínculo do solicitante indisponível.');
        const verifiedLinks = await tx.$queryRaw<Array<{ id: string }>>`SELECT id FROM beneficiary_links WHERE beneficiary_id=${app.beneficiaryId}::uuid AND user_id=${app.requesterId}::uuid AND status='VERIFIED' FOR SHARE`;
        if (!verifiedLinks.length) throw new UnprocessableEntityException('Vínculo indisponível.');
        const template = await tx.cardTemplate.findFirst({ where: { id: policy.templateId, active: true } });
        if (!template) throw new UnprocessableEntityException('Modelo homologado indisponível.');
        await tx.$queryRaw`SELECT id FROM beneficiaries WHERE id=${app.beneficiaryId}::uuid FOR UPDATE`;
        const source=app.sourceCardId?await lifecycleSource(tx,app.sourceCardId,app.requestKind):null;
        if(await tx.card.count({where:{beneficiaryId:app.beneficiaryId,status:{in:['ACTIVE','PREPARING','GENERATING']},...(source?{NOT:{id:source.id}}:{})}}))throw new ConflictException('Já existe carteira vigente ou em preparação.');
        const submitted = await tx.applicationVersion.findUniqueOrThrow({ where: { applicationId_version: { applicationId: id, version: app.submissionNumber } } });
        const snapshot = JSON.parse(decrypt(submitted.snapshotEncrypted, `application:${id}:version:${app.submissionNumber}`));
        if (snapshot.policyHash !== lookup(JSON.stringify(policy), 'issuance-policy')) throw new UnprocessableEntityException('Regras alteradas após o envio. Solicite complementação para nova conferência.');
        if(app.sourceCardId&&snapshot.lifecyclePolicyHash!==lookup(JSON.stringify(await lifecyclePolicy(tx)),'card-lifecycle-policy'))throw new UnprocessableEntityException('Regra de renovação ou segunda via alterada. Solicite complementação.');
        const documents = await tx.applicationDocument.findMany({ where: { applicationId: id, version: app.submissionNumber }, include: { file: true, documentType: true } });
        if (documents.some(d => d.file.scanStatus !== 'CLEAN' || !d.documentType.active || !d.documentType.allowedMimes.includes(d.file.mime) || d.file.sizeBytes > d.documentType.maxBytes)) throw new UnprocessableEntityException('Há documentos indisponíveis para emissão.');
        const requiredTypes = await tx.documentType.findMany({ where: { active: true, required: true }, select: { id: true } });
        if ([...requiredTypes.map(d => d.id), policy.photoDocumentTypeId].some(typeId => !documents.some(d => d.documentTypeId === typeId))) throw new UnprocessableEntityException('Os documentos exigidos foram alterados. Solicite complementação.');
        const cardId = randomUUID(); const verification = token();
        await tx.card.create({ data: { id: cardId, applicationId: id, beneficiaryId: app.beneficiaryId, templateId: policy.templateId, number: source?.number||app.protocol!, version: source?source.version+1:1, previousCardId:source?.id, status: 'PREPARING', verificationTokenHash: hash(verification), verificationTokenEncrypted: encrypt(verification, `card:${cardId}:verification`), snapshotEncrypted: encrypt(JSON.stringify({ ...snapshot, requestKind:app.requestKind, validityDays: policy.validityDays, policyReference: policy.reference, photoDocumentTypeId: policy.photoDocumentTypeId, template: { id: template.id, version: template.version, layout: template.layout, assetFileId: template.assetFileId } }), `card:${cardId}:snapshot`) } });
        await tx.job.create({ data: { kind: 'ISSUE_CARD', dedupeKey: `issue:${cardId}`, payload: { cardId } } });
      }
      const result = await tx.application.update({ where: { id }, data: { status, version: { increment: 1 } }, select: summary });
      await this.event(tx, actor, id, action, app.status, status, reason); await audit(tx, actor, action, 'Application', id, req.requestId);
      await this.notify(tx, app.requesterId, id, status, 'Há uma atualização na sua solicitação');
      await this.saveReceipt(tx, actor, id, action, key, dto, result); return result;
    });
  }
  async history(req: AuthRequest, id: string, purpose?: string) {
    return this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!); const app = await this.load(tx, actor, id, 'applications.history', false);
      const sensitive = await tx.beneficiary.count({ where: { id: app.beneficiaryId, AND: beneficiaryWhere(actor, 'beneficiaries.view_sensitive', app.status === 'DRAFT') } });
      if (sensitive && actor.context === 'INTERNAL' && !purpose) throw new UnprocessableEntityException('Informe a finalidade do acesso ao histórico.');
      await audit(tx, actor, 'applications.history', 'Application', id, req.requestId, purpose || 'Acompanhamento do pedido autorizado');
      const events = await tx.applicationEvent.findMany({ where: { applicationId: id }, orderBy: { occurredAt: 'asc' }, take: 500 });
      return events.map(({ reasonEncrypted, ...event }) => ({ ...event, reason: sensitive && reasonEncrypted ? decrypt(reasonEncrypted, `application:${id}:event`) : null }));
    });
  }
  private async load(tx: Prisma.TransactionClient, actor: Actor, id: string, action: string, lock = true) {
    if (lock) await tx.$queryRaw`SELECT id FROM applications WHERE id=${id}::uuid FOR UPDATE`;
    const app = await tx.application.findFirst({ where: { id, AND: applicationWhere(actor, action) } }); if (!app) throw new NotFoundException(); return app;
  }
  private event(tx: Prisma.TransactionClient, actor: Actor, id: string, action: string, fromStatus: ApplicationStatus | null, toStatus: ApplicationStatus, reason?: string) {
    return tx.applicationEvent.create({ data: { applicationId: id, actorId: actor.id, action, fromStatus, toStatus, reasonEncrypted: reason ? encrypt(reason, `application:${id}:event`) : null } });
  }
  private async notify(tx: Prisma.TransactionClient, userId: string, applicationId: string, type: string, title: string) {
    await tx.notification.create({ data: { userId, applicationId, type, title, body: 'Acesse sua conta para consultar os detalhes.' } });
    if (process.env.SMTP_HOST) {
      const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true } });
      await enqueueEmail(tx, user.email, title, `Há uma atualização no seu pedido. Acesse sua conta: ${process.env.WEB_ORIGIN}/cidadao/solicitacoes/${applicationId}`);
    }
  }
  private key(req: AuthRequest) { const key = req.get('idempotency-key'); if (!key || !/^[a-f0-9-]{36}$/i.test(key)) throw new BadRequestException('Informe Idempotency-Key com UUID.'); return key; }
  private async receipt(tx: Prisma.TransactionClient, actor: Actor, entityId: string, action: string, key: string, body: unknown) {
    const receipt = await tx.commandReceipt.findUnique({ where: { userId_action_entityId_key: { userId: actor.id, action, entityId, key } } });
    if (receipt && receipt.bodyHash !== lookup(JSON.stringify(body), 'command')) throw new ConflictException('Chave de idempotência reutilizada com conteúdo diferente.');
    return receipt?.result;
  }
  private saveReceipt(tx: Prisma.TransactionClient, actor: Actor, entityId: string, action: string, key: string, body: unknown, result: unknown) {
    return tx.commandReceipt.create({ data: { userId: actor.id, entityId, action, key, bodyHash: lookup(JSON.stringify(body), 'command'), result: JSON.parse(JSON.stringify(result)) } });
  }
}
@Controller('applications')
export class ApplicationsController {
  constructor(private service: ApplicationsService) {}
  @Require('applications.list') @Get() list(@Req() req: AuthRequest, @Query() page: PageQuery) { return this.service.list(req.actor!, page); }
  @Require('applications.view') @Get(':id') detail(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Query() q: DetailQuery) { return this.service.detail(req, id, q.purpose); }
  @Require('applications.create') @Post() create(@Req() req: AuthRequest, @Body() dto: CreateApplicationDto) { return this.service.create(req, dto); }
  @Require('applications.edit') @Patch(':id') refresh(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RefreshDraftDto) { return this.service.refresh(req, id, dto); }
  @Require('applications.edit', 'files.upload') @Post(':id/documents') attach(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: AttachDto) { return this.service.attach(req, id, dto); }
  @Require('applications.submit') @Post(':id/submit') submit(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: VersionDto) { return this.service.submit(req, id, dto); }
  @Require('applications.respond_complement') @Post(':id/complement') respond(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RespondDto) { return this.service.submit(req, id, dto, true); }
  @Require('applications.history') @Get(':id/history') history(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Query() q: DetailQuery) { return this.service.history(req, id, q.purpose); }
}
@InternalOnly() @Privileged() @Controller('admin/applications')
export class ReviewController {
  constructor(private service: ApplicationsService) {}
  @Require('applications.list') @Get() list(@Req() req: AuthRequest, @Query() page: PageQuery) { return this.service.list(req.actor!, page); }
  @Require('applications.view') @Get(':id') detail(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Query() q: DetailQuery) { return this.service.detail(req, id, q.purpose); }
  @Require('applications.assign') @Post(':id/assign') assign(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: VersionDto) { return this.service.assign(req, id, dto); }
  @Require('applications.approve') @Post(':id/approve') approve(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: VersionDto) { return this.service.decide(req, id, dto, 'approve'); }
  @Require('applications.reject') @Post(':id/reject') reject(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RejectDto) { return this.service.decide(req, id, dto, 'reject'); }
  @Require('applications.request_complement') @Post(':id/request-complement') complement(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ComplementDto) { return this.service.decide(req, id, dto, 'request_complement'); }
}
