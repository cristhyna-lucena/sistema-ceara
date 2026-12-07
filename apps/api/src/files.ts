import { Body, Controller, ForbiddenException, Get, Injectable, NotFoundException, OnModuleDestroy, OnModuleInit, Param, ParseUUIDPipe, Post, Query, Req, Res, UnprocessableEntityException, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Prisma } from '@prisma/client';
import { IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { createHash, randomUUID } from 'node:crypto';
import { Response } from 'express';
import { Database } from './database';
import { Actor, AuthRequest, Require } from './security';
import { audit, checkedActor, scopes } from './business-common';
import { decrypt, encrypt } from './crypto';
import { PrivateStorage } from './storage';
import { scanBytes } from './antivirus';
import { recoverExhaustedJobs } from './job-recovery';
class UploadDto { @IsUUID('4') documentTypeId!: string; }
class PurposeDto { @IsOptional() @IsString() @MinLength(10) @MaxLength(250) purpose?: string; }
export function detectDocument(bytes: Buffer): string | null {
 if (bytes.length > 20 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) && bytes.subarray(-8, -4).toString() === 'IEND') return 'image/png';
 if (bytes.length > 4 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 && bytes[bytes.length - 2] === 255 && bytes[bytes.length - 1] === 217) return 'image/jpeg';
 if (bytes.subarray(0, 5).toString() === '%PDF-' && /%%EOF\s*$/.test(bytes.subarray(-1024).toString('latin1'))) return 'application/pdf';
 return null;
}
function fileWhere(actor: Actor, action: string): Prisma.FileWhereInput {
 const allowed = scopes(actor, action); const OR: Prisma.FileWhereInput[] = [];
 if (allowed.includes('MUNICIPAL')) OR.push({});
 if (allowed.includes('ASSIGNED')) OR.push({ documents: { some: { application: { assignedTo: actor.id } } } });
 if (allowed.includes('OWN')) OR.push({ uploadedBy: actor.id }, { documents: { some: { application: { beneficiary: { archivedAt: null, links: { some: { userId: actor.id, status: 'VERIFIED' } } } } } } });
 return { OR };
}
@Injectable()
export class FilesService {
 constructor(private db: Database, private storage: PrivateStorage) {}
 async upload(req: AuthRequest, file: Express.Multer.File | undefined, dto: UploadDto) {
  if (!scopes(req.actor!, 'files.upload').some(s => s === 'OWN' || s === 'MUNICIPAL')) throw new ForbiddenException('Upload sem registro atribuído exige escopo próprio ou municipal.');
  if (!file) throw new UnprocessableEntityException('Selecione um arquivo.');
  const mime = detectDocument(file.buffer);
  const extension = file.originalname.split('.').pop()?.toLowerCase();
  const extensions: Record<string, string[]> = { 'application/pdf': ['pdf'], 'image/png': ['png'], 'image/jpeg': ['jpg', 'jpeg'] };
  if (!mime || mime !== file.mimetype || !extensions[mime].includes(extension || '')) throw new UnprocessableEntityException('Formato, extensão e conteúdo do arquivo precisam corresponder.');
  const type = await this.db.documentType.findFirst({ where: { id: dto.documentTypeId, active: true } });
  if (!type || !type.allowedMimes.includes(mime) || BigInt(file.size) > type.maxBytes) throw new UnprocessableEntityException('Arquivo incompatível com o documento solicitado.');
  const id = randomUUID(); const storageKey = `quarantine/${id}`;
  await this.storage.put(storageKey, file.buffer, `file:${id}`);
  try {
   return await this.db.$transaction(async tx => {
    const actor = await checkedActor(tx, req.actor!);
    const row = await tx.file.create({ data: { id, uploadedBy: actor.id, storageKey, originalNameEncrypted: encrypt(file.originalname, `file:${id}:name`), mime, sizeBytes: BigInt(file.size), sha256: createHash('sha256').update(file.buffer).digest('hex') } });
    await tx.job.create({ data: { kind: 'SCAN_FILE', dedupeKey: `scan:${id}`, payload: { fileId: id } } });
    await audit(tx, actor, 'files.upload', 'File', id, req.requestId);
    return { id: row.id, mime: row.mime, sizeBytes: Number(row.sizeBytes), scanStatus: row.scanStatus };
   });
  } catch (error) { await this.storage.remove(storageKey).catch(() => undefined); throw error; }
 }
 async metadata(req: AuthRequest, id: string) {
  const file = await this.db.file.findFirst({ where: { id, AND: fileWhere(req.actor!, 'files.view') }, select: { id: true, mime: true, sizeBytes: true, scanStatus: true, createdAt: true } });
  if (!file) throw new NotFoundException(); return { ...file, sizeBytes: Number(file.sizeBytes) };
 }
 async download(req: AuthRequest, id: string, purpose?: string) {
  const actor = req.actor!;
  if (actor.context === 'INTERNAL' && !purpose) throw new UnprocessableEntityException('Informe a finalidade do download.');
  const where: Prisma.FileWhereInput = { id, scanStatus: 'CLEAN', pdfCards: { none: {} }, imageCards: { none: {} }, AND: [fileWhere(actor, 'files.download'), fileWhere(actor, 'files.view_sensitive')] };
  const file = await this.db.file.findFirst({ where }); if (!file) throw new NotFoundException();
  const bytes = await this.storage.get(file.storageKey, `file:${id}`);
  if (createHash('sha256').update(bytes).digest('hex') !== file.sha256) throw new UnprocessableEntityException('Integridade do arquivo não confirmada.');
  await this.db.$transaction(async tx => {
   const current = await checkedActor(tx, actor);
   if (!await tx.file.count({ where: { id, scanStatus: 'CLEAN', pdfCards: { none: {} }, imageCards: { none: {} }, AND: [fileWhere(current, 'files.download'), fileWhere(current, 'files.view_sensitive')] } })) throw new NotFoundException();
   await audit(tx, current, 'files.download', 'File', id, req.requestId, purpose || 'Download do titular ou responsável autorizado');
  });
  return { bytes, mime: file.mime, filename: decrypt(file.originalNameEncrypted, `file:${id}:name`) };
 }
}
@Injectable()
export class FileScanWorker implements OnModuleInit, OnModuleDestroy {
 private timer?: ReturnType<typeof setInterval>; private pending?: Promise<void>;
 constructor(private db: Database, private storage: PrivateStorage) {}
 onModuleInit() {
  if (!process.env.CLAMD_HOST) return;
  this.timer = setInterval(() => { if (!this.pending) this.pending = this.tick().catch(() => { console.error('Falha operacional no worker de arquivos.'); }).finally(() => { this.pending = undefined; }); }, 2000); this.timer.unref();
 }
 async onModuleDestroy() { if (this.timer) clearInterval(this.timer); await this.pending; }
 async tick() {
  await recoverExhaustedJobs(this.db, 'SCAN_FILE');
  const leaseToken = randomUUID();
  const jobs = await this.db.$queryRaw<Array<{ id: string; attempts: number; payload: Prisma.JsonValue }>>`
   UPDATE jobs SET status='RUNNING', attempts=attempts+1, lease_until=now()+interval '120 seconds', payload=payload || jsonb_build_object('leaseToken',${leaseToken}::text)
   WHERE id=(SELECT id FROM jobs WHERE kind='SCAN_FILE' AND attempts<5 AND ((status='PENDING' AND next_run_at<=now()) OR (status='RUNNING' AND lease_until<now())) ORDER BY next_run_at FOR UPDATE SKIP LOCKED LIMIT 1)
   RETURNING id,attempts,payload`;
  const job = jobs[0]; if (!job) return; const fileId = (job.payload as { fileId: string }).fileId;
  try {
   const file = await this.db.file.findUniqueOrThrow({ where: { id: fileId } }); const bytes = await this.storage.get(file.storageKey, `file:${fileId}`);
   if (createHash('sha256').update(bytes).digest('hex') !== file.sha256) throw new Error('Integridade inválida.');
   const scanStatus = await scanBytes(bytes);
   await this.db.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM jobs WHERE id=${job.id}::uuid FOR UPDATE`;
    if (!await tx.job.count({ where: { id: job.id, status: 'RUNNING', attempts: job.attempts, payload: { path: ['leaseToken'], equals: leaseToken } } })) return;
    await tx.file.update({ where: { id: fileId }, data: { scanStatus } });
    await tx.job.update({ where: { id: job.id }, data: { status: 'SUCCEEDED', leaseUntil: null, lastError: null } });
    await tx.auditEvent.create({ data: { action: 'files.scan', entityType: 'File', entityId: fileId, result: scanStatus, correlationId: job.id } });
   });
  } catch {
   await this.db.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM jobs WHERE id=${job.id}::uuid FOR UPDATE`;
    if (!await tx.job.count({ where: { id: job.id, status: 'RUNNING', attempts: job.attempts, payload: { path: ['leaseToken'], equals: leaseToken } } })) return;
    await tx.file.updateMany({ where: { id: fileId }, data: { scanStatus: job.attempts >= 5 ? 'ERROR' : 'QUARANTINED' } });
    await tx.job.update({ where: { id: job.id }, data: { status: job.attempts >= 5 ? 'FAILED' : 'PENDING', leaseUntil: null, nextRunAt: new Date(Date.now() + 2 ** job.attempts * 15000), lastError: 'FILE_SCAN_FAILED' } });
   });
  }
 }
}
@Controller('files')
export class FilesController {
 constructor(private service: FilesService) {}
 @Require('files.upload') @Post() @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 20 * 1024 * 1024, files: 1, fields: 1 } }))
 upload(@Req() req: AuthRequest, @UploadedFile() file: Express.Multer.File | undefined, @Body() dto: UploadDto) { return this.service.upload(req, file, dto); }
 @Require('files.view') @Get(':id') metadata(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string) { return this.service.metadata(req, id); }
 @Require('files.download', 'files.view_sensitive') @Get(':id/download')
 async download(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Query() query: PurposeDto, @Res() res: Response) {
  const file = await this.service.download(req, id, query.purpose);
  res.setHeader('Content-Type', file.mime); res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(file.filename)}`); res.send(file.bytes);
 }
}
