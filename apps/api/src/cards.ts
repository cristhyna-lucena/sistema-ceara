import {lifecyclePolicy,lifecycleSource} from './card-lifecycle';
import { Controller, Get, Post, Body, Param, ParseUUIDPipe, Query, Req, Res, Injectable, NotFoundException, UnprocessableEntityException, OnModuleInit, OnModuleDestroy, ConflictException, HttpCode } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {IsIn, IsString, MinLength, MaxLength, IsOptional, Matches } from 'class-validator';
import { createHash, randomUUID } from 'node:crypto';
import { Response } from 'express';
import { Database } from './database';
import { PrivateStorage } from './storage';
import { Actor, AuthRequest, hash, Public, Require, InternalOnly, Privileged } from './security';
import { audit, auditPrivateReason, checkedActor, PageQuery, scopes } from './business-common';
import { decrypt, encrypt,lookup } from './crypto';
import { renderCard, validateLayout, verificationUrl } from './card-renderer';
import { scanBytes } from './antivirus';
import { municipalDate } from './dates';
import { recoverExhaustedJobs } from './job-recovery';

const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
const summary = { id: true, beneficiaryId: true, applicationId: true, number: true, version: true, status: true, issuedAt: true, validUntil: true } as const;
function where(actor: Actor, action: string): Prisma.CardWhereInput {
  const OR: Prisma.CardWhereInput[] = [];
  for (const scope of scopes(actor, action)) {
    if (scope === 'MUNICIPAL') OR.push({});
    if (scope === 'ASSIGNED') OR.push({ application: { assignedTo: actor.id } });
    if (scope === 'OWN') OR.push({ beneficiary: { archivedAt: null, links: { some: { userId: actor.id, status: 'VERIFIED' } } } });
  }
  return { OR };
}
class Purpose { @IsOptional() @IsString() @MinLength(10) @MaxLength(250) purpose?: string; }
class OperationPurpose { @IsString() @MinLength(10) @MaxLength(250) purpose!:string; }
const cardStates=['PREPARING','GENERATING','ACTIVE','REVOKED','REPLACED'];
class OperationPage extends PageQuery { @IsOptional() @IsIn(cardStates) status?:'PREPARING'|'GENERATING'|'ACTIVE'|'REVOKED'|'REPLACED'; @IsOptional() @IsString() @MinLength(1) @MaxLength(80) number?:string; }
class Reason { @IsString() @MinLength(10) @MaxLength(1000) reason!: string; @IsOptional() @IsIn(cardStates) expectedStatus?:string; }
class VerificationToken { @IsString() @Matches(/^[a-zA-Z0-9_-]{43}$/) token!: string; }
@Injectable()
export class CardsService {
  constructor(private db: Database, private storage: PrivateStorage) {}
  list(actor: Actor, page: PageQuery) {
    return this.db.card.findMany({ where: where(actor, 'cards.list'), select: summary, orderBy: { number: 'desc' }, take: page.limit, skip: (page.page-1)*page.limit });
  }
  async detail(actor: Actor, id: string) {
    const card = await this.db.card.findFirst({ where: { id, AND: where(actor, 'cards.view') }, select: summary });
    if (!card) throw new NotFoundException(); return card;
  }
  async operations(actor:Actor,page:OperationPage){
    const rows=await this.db.card.findMany({where:{AND:[where(actor,'cards.list'),...(page.status?[{status:page.status}]:[]),...(page.number?[{number:page.number.trim()}]:[])]},select:summary,orderBy:[{number:'desc'},{version:'desc'},{id:'asc'}],take:page.limit,skip:(page.page-1)*page.limit});
    const jobs=await this.db.job.findMany({where:{kind:'ISSUE_CARD',dedupeKey:{in:rows.map(row=>'issue:'+row.id)}},select:{dedupeKey:true,status:true,attempts:true,nextRunAt:true}});
    const issuance=new Map(jobs.map(({dedupeKey,...state})=>[dedupeKey,state]));
    return rows.map(row=>({...row,issuance:issuance.get('issue:'+row.id)||null}));
  }
  async operationDetail(req:AuthRequest,id:string,purpose:string){
    if(purpose.trim().length<10)throw new UnprocessableEntityException('Informe uma finalidade válida para a consulta.');
    return this.db.$transaction(async tx=>{
      const actor=await checkedActor(tx,req.actor!);
      const card=await tx.card.findFirst({where:{id,AND:where(actor,'cards.view')},select:{...summary,application:{select:{protocol:true,status:true}}}});
      if(!card)throw new NotFoundException();
      const job=await tx.job.findFirst({where:{kind:'ISSUE_CARD',dedupeKey:'issue:'+id},select:{status:true,attempts:true,nextRunAt:true,leaseUntil:true}});
      const [retry,revoke,pdf,image]=await Promise.all(['cards.retry','cards.revoke','cards.download_pdf','cards.download_image'].map(action=>tx.card.count({where:{id,AND:where(actor,action)}})));
      await audit(tx,actor,'cards.view','Card',id,req.requestId,purpose.trim());
      return {...card,issuance:job,processingEnabled:!!process.env.CARD_VERIFICATION_ORIGIN,actions:{retry:!!retry&&card.status==='PREPARING'&&job?.status==='FAILED',revoke:!!revoke&&['PREPARING','GENERATING','ACTIVE'].includes(card.status),pdf:!!pdf&&card.status==='ACTIVE',image:!!image&&card.status==='ACTIVE'}};
    });
  }
  async download(req: AuthRequest, id: string, kind: 'pdf' | 'image', purpose?: string, sharing = false) {
    if (req.actor!.context === 'INTERNAL' && (!purpose||purpose.trim().length<10)) throw new UnprocessableEntityException('Informe a finalidade do download.');
    const action = kind === 'pdf' ? 'cards.download_pdf' : 'cards.download_image';
    const allowed = (actor: Actor): Prisma.CardWhereInput => ({id,status:'ACTIVE',AND:[where(actor,action),...(sharing?[where(actor,'cards.share'),{validUntil:{gte:new Date(municipalDate()+'T00:00:00Z')}}]:[])]});
    const card = await this.db.card.findFirst({ where: allowed(req.actor!), include: { pdf: true, image: true } });
    const file = kind === 'pdf' ? card?.pdf : card?.image;
    if (!card || !file || file.scanStatus !== 'CLEAN') throw new NotFoundException();
    const bytes = await this.storage.get(file.storageKey, `file:${file.id}`);
    if (digest(bytes) !== file.sha256) throw new UnprocessableEntityException('Integridade da carteira não confirmada.');
    await this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!);
      await tx.$queryRaw`SELECT id FROM cards WHERE id=${id}::uuid FOR SHARE`;
      if (!await tx.card.count({ where: { ...allowed(actor), ...(kind === 'pdf' ? { pdfFileId: file.id, pdf: { scanStatus: 'CLEAN' } } : { imageFileId: file.id, image: { scanStatus: 'CLEAN' } }) } })) throw new NotFoundException();
      await audit(tx, actor, action, 'Card', id, req.requestId, purpose || 'Download da carteira pelo titular ou responsável autorizado');
      if(sharing)await audit(tx,actor,'cards.share','Card',id,req.requestId,purpose||'Preparação de arquivo para compartilhamento solicitado pelo titular ou responsável');
    });
    return { bytes, mime: file.mime, name: `carteira.${kind === 'pdf' ? 'pdf' : 'png'}` };
  }
  async verification(raw: string) {
    if (!/^[a-zA-Z0-9_-]{43}$/.test(raw)) return { status: 'NOT_FOUND' };
    const card = await this.db.card.findUnique({ where: { verificationTokenHash: hash(raw) } });
    if (!card || !['ACTIVE','REVOKED','REPLACED'].includes(card.status)) return { status: 'NOT_FOUND' };
    const status = card.status === 'REVOKED' ? 'REVOKED' : card.status === 'REPLACED' ? 'REPLACED' : card.validUntil && card.validUntil.toISOString().slice(0,10) < municipalDate() ? 'EXPIRED' : 'VALID';
    const snapshot = JSON.parse(decrypt(card.snapshotEncrypted, `card:${card.id}:snapshot`));
    const layout = validateLayout(snapshot.template?.layout);
    return { status, ...(layout.publicFields.includes('number') ? { number: card.number } : {}) };
  }
  async revoke(req: AuthRequest, id: string, reason: string,expectedStatus?:string) {
    if(reason.trim().length<10)throw new UnprocessableEntityException('Informe uma justificativa válida.');
    return this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!);
      await tx.$queryRaw`SELECT id FROM jobs WHERE dedupe_key=${'issue:'+id} AND kind='ISSUE_CARD' FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM cards WHERE id=${id}::uuid FOR UPDATE`;
      const card = await tx.card.findFirst({ where: { id, AND: where(actor, 'cards.revoke') } });
      if (!card) throw new NotFoundException();
      if(expectedStatus&&card.status!==expectedStatus)throw new ConflictException('A situação da carteira mudou. Atualize e confira antes de revogar.');
      if (!['ACTIVE','PREPARING','GENERATING'].includes(card.status)) throw new ConflictException('Carteira já revogada ou substituída.');
      await tx.card.update({ where: { id }, data: { status: 'REVOKED' } });
      // Invalidate a running lease before the worker can commit generated files.
      await tx.job.updateMany({where:{kind:'ISSUE_CARD',dedupeKey:'issue:'+id,status:{in:['PENDING','RUNNING']}},data:{status:'FAILED',leaseUntil:null,lastError:'CARD_REVOKED'}});
      await auditPrivateReason(tx, actor, 'cards.revoke', 'Card', id, req.requestId, reason);
      await tx.notification.create({ data: { userId: (await tx.application.findUniqueOrThrow({ where: { id: card.applicationId } })).requesterId, applicationId: card.applicationId, type: 'CARD_REVOKED', title: 'Atualização na sua carteira', body: 'Consulte a situação na área de acompanhamento.' } });
      return { id, status: 'REVOKED' };
    });
  }
  async retry(req: AuthRequest, id: string, reason: string,expectedStatus?:string) {
    if(reason.trim().length<10)throw new UnprocessableEntityException('Informe uma justificativa válida.');
    return this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!);
      // Worker/recovery lock job before card. Keep the same order when rescheduling.
      await tx.$queryRaw`SELECT id FROM jobs WHERE dedupe_key=${'issue:'+id} AND kind='ISSUE_CARD' FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM cards WHERE id=${id}::uuid FOR UPDATE`;
      const card = await tx.card.findFirst({ where: { id, status: 'PREPARING', AND: where(actor, 'cards.retry') } });
      if (!card) throw new NotFoundException();
      if(expectedStatus&&card.status!==expectedStatus)throw new ConflictException('A situação da carteira mudou. Atualize antes de tentar novamente.');
      const changed = await tx.job.updateMany({ where: {kind:'ISSUE_CARD', dedupeKey: `issue:${id}`, status: 'FAILED' }, data: { status: 'PENDING', attempts: 0, nextRunAt: new Date(), leaseUntil: null, lastError: null } });
      if (!changed.count) throw new ConflictException('Emissão já agendada ou em andamento.');
      await auditPrivateReason(tx, actor, 'cards.retry', 'Card', id, req.requestId, reason);
      return { id, scheduled: true };
    });
  }
}
@Controller('cards')
export class CardsController {
  constructor(private service: CardsService) {}
  @Require('cards.list') @Get() list(@Req() req: AuthRequest, @Query() page: PageQuery) { return this.service.list(req.actor!, page); }
  @Require('cards.view') @Get(':id') detail(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string) { return this.service.detail(req.actor!, id); }
  @Require('cards.download_pdf') @Get(':id/pdf') pdf(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Query() query: Purpose, @Res() res: Response) { return this.download(req, id, 'pdf', query.purpose, res); }
  @Require('cards.download_image') @Get(':id/image') image(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Query() query: Purpose, @Res() res: Response) { return this.download(req, id, 'image', query.purpose, res); }
  @Require('cards.share','cards.download_pdf') @Get(':id/share/pdf') sharePdf(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Query() query:Purpose,@Res() res:Response){return this.download(req,id,'pdf',query.purpose,res,true);}
  @Require('cards.share','cards.download_image') @Get(':id/share/image') shareImage(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Query() query:Purpose,@Res() res:Response){return this.download(req,id,'image',query.purpose,res,true);}
  private async download(req: AuthRequest, id: string, type: 'pdf'|'image', purpose: string | undefined, res: Response, sharing=false) {
    const file = await this.service.download(req, id, type, purpose,sharing);
    res.set({ 'Content-Type': file.mime, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Content-Disposition': `attachment; filename="${file.name}"` }); res.send(file.bytes);
  }
  @InternalOnly() @Privileged() @Require('cards.revoke') @Post(':id/revoke') revoke(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: Reason) { return this.service.revoke(req, id, dto.reason,dto.expectedStatus); }
  @InternalOnly() @Privileged() @Require('cards.retry') @Post(':id/retry') retry(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: Reason) { return this.service.retry(req, id, dto.reason,dto.expectedStatus); }
}
@InternalOnly() @Privileged() @Controller('admin/cards')
export class CardOperationsController {
  constructor(private service:CardsService){}
  @Require('cards.list') @Get() list(@Req() req:AuthRequest,@Query() page:OperationPage){return this.service.operations(req.actor!,page);}
  @Require('cards.view') @Get(':id/operations') detail(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Query() query:OperationPurpose){return this.service.operationDetail(req,id,query.purpose);}
}
@Controller('verification')
export class VerificationController {
  constructor(private service: CardsService) {}
  @Public() @Post() @HttpCode(200) async verify(@Body() dto: VerificationToken, @Res({ passthrough: true }) res: Response) {
    res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' });
    return this.service.verification(dto.token);
  }
}

type IssueSnapshot = { fullName: string; validityDays: number; photoDocumentTypeId: string; documents: Array<{ documentTypeId: string; fileId: string }>; template: { id: string; version: number; layout: unknown; assetFileId?: string }; [key: string]: unknown };
@Injectable()
export class CardIssueWorker implements OnModuleInit, OnModuleDestroy {
  private timer?: ReturnType<typeof setInterval>; private pending?: Promise<void>;
  constructor(private db: Database, private storage: PrivateStorage) {}
  onModuleInit() {
    if (!process.env.CARD_VERIFICATION_ORIGIN) return;
    this.timer = setInterval(() => { if (!this.pending) this.pending = this.tick().catch(() => console.error('Falha operacional na fila de emissão.')).finally(() => { this.pending = undefined; }); }, 2000); this.timer.unref();
  }
  async onModuleDestroy() { if (this.timer) clearInterval(this.timer); await this.pending; }
  async tick() {
    if (!process.env.CARD_VERIFICATION_ORIGIN) return;
    await recoverExhaustedJobs(this.db, 'ISSUE_CARD');
    const lease = randomUUID();
    const jobs = await this.db.$queryRaw<Array<{ id: string; attempts: number; payload: Prisma.JsonValue }>>`UPDATE jobs SET status='RUNNING',attempts=attempts+1,payload=payload || jsonb_build_object('leaseToken',${lease}::text),lease_until=now()+interval '300 seconds' WHERE id=(SELECT id FROM jobs WHERE kind='ISSUE_CARD' AND attempts<5 AND ((status='PENDING' AND next_run_at<=now()) OR (status='RUNNING' AND lease_until<now())) ORDER BY next_run_at FOR UPDATE SKIP LOCKED LIMIT 1) RETURNING id,attempts,payload`;
    const job = jobs[0]; if (!job) return;
    const id = (job.payload as { cardId: string }).cardId, stored: string[] = [];
    let committed = false;
    try {
      const card = await this.db.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM jobs WHERE id=${job.id}::uuid FOR UPDATE`;
        if (!await tx.job.count({ where: { id: job.id, status: 'RUNNING', attempts: job.attempts, payload: { path: ['leaseToken'], equals: lease } } })) throw new Error('Lease perdida.');
        await tx.$queryRaw`SELECT id FROM cards WHERE id=${id}::uuid FOR UPDATE`;
        const row = await tx.card.findUniqueOrThrow({ where: { id } });
        if (row.status === 'ACTIVE') { await tx.job.update({ where: { id: job.id }, data: { status: 'SUCCEEDED', leaseUntil: null } }); return null; }
        if (!['PREPARING','GENERATING'].includes(row.status)) throw new Error('Carteira indisponível.');
        const snapshot = JSON.parse(decrypt(row.snapshotEncrypted, `card:${id}:snapshot`)) as IssueSnapshot;
        validateLayout(snapshot.template?.layout);
        if (!Number.isInteger(snapshot.validityDays) || snapshot.validityDays < 1 || snapshot.validityDays > 36500) throw new Error('Validade ausente.');
        const issuedAt = row.issuedAt || new Date();
        const previous=row.previousCardId?await lifecycleSource(tx,row.previousCardId,String(snapshot.requestKind)):null;
        const validUntil = row.validUntil || (snapshot.requestKind==='REISSUE'?previous?.validUntil:null) || new Date(new Date(municipalDate(issuedAt) + 'T00:00:00Z').getTime() + snapshot.validityDays * 86400000);
        return tx.card.update({ where: { id }, data: { status: 'GENERATING', issuedAt, validUntil }, include: { application: true } });
      });
      if (!card) return;
      const snapshot = JSON.parse(decrypt(card.snapshotEncrypted, `card:${id}:snapshot`)) as IssueSnapshot;
      const photoId = snapshot.documents?.find(document => document.documentTypeId === snapshot.photoDocumentTypeId)?.fileId;
      if (!photoId) throw new Error('Foto homologada indisponível.');
      const sourceFiles = await this.db.file.findMany({ where: { id: { in: [photoId, ...(snapshot.template.assetFileId ? [snapshot.template.assetFileId] : [])] }, scanStatus: 'CLEAN' } });
      async function bytes(storage: PrivateStorage, file: typeof sourceFiles[number] | undefined) {
        if (!file || !['image/jpeg','image/png'].includes(file.mime)) throw new Error('Imagem não conferida.');
        const data = await storage.get(file.storageKey, `file:${file.id}`); if (digest(data) !== file.sha256) throw new Error('Integridade inválida.'); return data;
      }
      const photo = await bytes(this.storage, sourceFiles.find(file => file.id === photoId));
      const background = snapshot.template.assetFileId ? await bytes(this.storage, sourceFiles.find(file => file.id === snapshot.template.assetFileId)) : undefined;
      const url = verificationUrl(process.env.CARD_VERIFICATION_ORIGIN!, decrypt(card.verificationTokenEncrypted, `card:${id}:verification`));
      const output = await renderCard(snapshot.template.layout, { ...snapshot, number: card.number, issuedAt: municipalDate(card.issuedAt!), validUntil: card.validUntil!.toISOString().slice(0,10) }, url, photo, background);
      if (await scanBytes(output.pdf) !== 'CLEAN' || await scanBytes(output.png) !== 'CLEAN') throw new Error('Verificação dos artefatos não concluída.');
      const artifacts = [{ id: randomUUID(), mime: 'application/pdf', data: output.pdf, name: 'carteira.pdf' }, { id: randomUUID(), mime: 'image/png', data: output.png, name: 'carteira.png' }];
      for (const file of artifacts) { const key = `cards/${id}/${file.id}`; await this.storage.put(key, file.data, `file:${file.id}`); stored.push(key); }
      await this.db.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM jobs WHERE id=${job.id}::uuid FOR UPDATE`;
        if (!await tx.job.count({ where: { id: job.id, status: 'RUNNING', attempts: job.attempts, payload: { path: ['leaseToken'], equals: lease } } })) throw new Error('Lease perdida.');
        await tx.$queryRaw`SELECT id FROM cards WHERE id=${id}::uuid FOR UPDATE`;
        for (const file of [...sourceFiles].sort((a,b) => a.id.localeCompare(b.id))) {
          await tx.$queryRaw`SELECT id FROM files WHERE id=${file.id}::uuid FOR SHARE`;
          if (!await tx.file.count({ where: { id: file.id, scanStatus: 'CLEAN', sha256: file.sha256 } })) throw new Error('Imagem perdeu autorização.');
        }
        const policy = await tx.setting.findUnique({ where: { key: 'issuance.policy' } });
        if (!(policy?.value as { approved?: boolean } | null)?.approved || !await tx.cardTemplate.count({ where: { id: card.templateId, active: true } })) throw new Error('Homologação retirada.');
        if (!await tx.card.count({ where: { id, status: 'GENERATING', application: { status: 'APPROVED', requester: { active: true } }, beneficiary: { archivedAt: null, links: { some: { userId: card.application.requesterId, status: 'VERIFIED' } } } } })) throw new Error('Emissão perdeu autorização.');
        if(card.previousCardId){
          await tx.$queryRaw`SELECT id FROM cards WHERE id=${card.previousCardId}::uuid FOR UPDATE`;
          const source=await lifecycleSource(tx,card.previousCardId,String(snapshot.requestKind));
          if(snapshot.lifecyclePolicyHash!==lookup(JSON.stringify(await lifecyclePolicy(tx)),'card-lifecycle-policy'))throw new Error('Regra de substituição alterada.');
          if(source.beneficiaryId!==card.beneficiaryId||source.number!==card.number||source.version+1!==card.version)throw new Error('Versão de origem alterada.');
          await tx.card.update({where:{id:source.id},data:{status:'REPLACED'}});
          await tx.auditEvent.create({data:{action:'cards.replace',entityType:'Card',entityId:source.id,result:'SUCCESS',correlationId:job.id,metadata:{replacementId:id}}});
        }
        for (const file of artifacts) await tx.file.create({ data: { id: file.id, uploadedBy: card.application.requesterId, storageKey: `cards/${id}/${file.id}`, originalNameEncrypted: encrypt(file.name, `file:${file.id}:name`), mime: file.mime, sizeBytes: BigInt(file.data.length), sha256: digest(file.data), scanStatus: 'CLEAN' } });
        await tx.card.update({ where: { id }, data: { status: 'ACTIVE', pdfFileId: artifacts[0].id, imageFileId: artifacts[1].id } });
        await tx.application.update({ where: { id: card.applicationId }, data: { status: 'ISSUED', version: { increment: 1 } } });
        await tx.job.update({ where: { id: job.id }, data: { status: 'SUCCEEDED', leaseUntil: null, lastError: null } });
        await tx.notification.create({ data: { userId: card.application.requesterId, applicationId: card.applicationId, type: 'CARD_ISSUED', title: 'Atualização na sua solicitação', body: 'Sua carteira está disponível na área de acompanhamento.' } });
        await tx.auditEvent.create({ data: { action: 'cards.issue', entityType: 'Card', entityId: id, result: 'SUCCESS', correlationId: job.id } });
      }); committed = true;
    } catch {
      await this.db.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM jobs WHERE id=${job.id}::uuid FOR UPDATE`;
        if (!await tx.job.count({ where: { id: job.id, status: 'RUNNING', attempts: job.attempts, payload: { path: ['leaseToken'], equals: lease } } })) return;
        await tx.card.updateMany({ where: { id, status: 'GENERATING' }, data: { status: 'PREPARING' } });
        await tx.job.update({ where: { id: job.id }, data: { status: job.attempts >= 5 ? 'FAILED' : 'PENDING', leaseUntil: null, nextRunAt: new Date(Date.now() + 2 ** job.attempts * 15000), lastError: 'CARD_ISSUANCE_FAILED' } });
      });
    } finally {
      if (!committed) for (const key of stored) await this.storage.remove(key).catch(() => console.error('Artefato temporário de emissão aguarda limpeza.'));
    }
  }
}
