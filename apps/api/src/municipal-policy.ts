import { Body,ConflictException, Controller, Get, Injectable, Patch, Req, UnprocessableEntityException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ArrayUnique, IsArray, IsBoolean, IsIn, IsInt,IsOptional, IsString, IsUUID,Matches, Max, MaxLength, Min, MinLength, ValidateIf, validateSync } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { Database } from './database';
import { AuthRequest, hash, InternalOnly, Privileged, Require } from './security';
import { audit, checkedActor, requireScope } from './business-common';
import {lookup} from './crypto';
export class MunicipalPolicyDto {
  @IsBoolean() approved!: boolean;
  @IsString() @MinLength(5) @MaxLength(250) reference!: string;
  @ValidateIf(o => o.approved) @IsUUID('4') photoDocumentTypeId!: string;
  @ValidateIf(o => o.approved) @IsUUID('4') templateId!: string;
  @ValidateIf(o => o.approved) @IsBoolean() cpfRequired!: boolean;
  @ValidateIf(o => o.approved) @IsBoolean() separationOfDuties!: boolean;
  @ValidateIf(o => o.approved) @IsInt() @Min(1) @Max(36500) validityDays!: number;
  @ValidateIf(o => o.approved) @IsArray() @ArrayUnique() @IsIn(['fullName', 'birthDate', 'cpf', 'address', 'phone', 'socialName'], { each: true }) requiredFields!: string[];
}
class EditMunicipalPolicyDto extends MunicipalPolicyDto { @IsOptional() @Matches(/^[a-f0-9]{64}$/) revision?:string; }
const revision = (value:unknown) => lookup(JSON.stringify(value),'issuance-policy-edit');
@Injectable()
export class MunicipalPolicyService {
  constructor(private db: Database) {}
  async load(tx: Prisma.TransactionClient | Database = this.db): Promise<MunicipalPolicyDto> {
    await tx.$queryRaw`SELECT id FROM settings WHERE key='issuance.policy' FOR SHARE`;
    const setting = await tx.setting.findUnique({ where: { key: 'issuance.policy' } });
    const policy = plainToInstance(MunicipalPolicyDto, setting?.value);
    if (!policy || !policy.approved || validateSync(policy, { whitelist: true, forbidNonWhitelisted: true }).length) throw new UnprocessableEntityException('Regras municipais de emissão ainda não homologadas.');
    return policy;
  }
}
@InternalOnly() @Privileged() @Controller('admin/settings')
export class MunicipalPolicyController {
  constructor(private db: Database) {}
  @Require('settings.view') @Get()
  async view(@Req() req: AuthRequest) {
    requireScope(req.actor!, 'settings.view', 'MUNICIPAL');
    const setting = await this.db.setting.findUnique({ where: { key: 'issuance.policy' }, select: { key: true, value: true, updatedAt: true } });
    return {...(setting || { key: 'issuance.policy', value: { approved: false } }),revision:revision(setting?.value??null)};
  }
  @Require('settings.edit') @Patch()
  async save(@Req() req: AuthRequest, @Body() dto: EditMunicipalPolicyDto) {
    return this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!); requireScope(actor, 'settings.edit', 'MUNICIPAL');
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(730104)`;
      const previous = await tx.setting.findUnique({ where: { key: 'issuance.policy' } });
      if(dto.revision && dto.revision!==revision(previous?.value??null)) throw new ConflictException('As regras foram alteradas. Recarregue antes de salvar.');
      if(dto.reference.trim().length<5) throw new UnprocessableEntityException('Informe a referência da regra municipal.');
      if (dto.approved) {
        const photo = await tx.documentType.findFirst({ where: { id: dto.photoDocumentTypeId, active: true } });
        const template = await tx.cardTemplate.findFirst({ where: { id: dto.templateId, active: true } });
        if (!photo || !photo.allowedMimes.some(m => m.startsWith('image/')) || !template) throw new UnprocessableEntityException('Documento de foto e modelo publicado precisam estar disponíveis.');
      }
      const {revision:ignored,...payload}=dto;
      const value = JSON.parse(JSON.stringify({...payload,reference:dto.reference.trim()})) as Prisma.InputJsonValue;
      const result = await tx.setting.upsert({ where: { key: 'issuance.policy' }, create: { key: 'issuance.policy', value, updatedBy: actor.id }, update: { value, updatedBy: actor.id } });
      await tx.auditEvent.create({ data: { actorId: actor.id, action: 'settings.edit', entityType: 'Setting', entityId: result.id, result: 'SUCCESS', correlationId: req.requestId, metadata: { key: result.key, before: previous?.value || {}, after: value } } });
      return { key: result.key, value: result.value, updatedAt: result.updatedAt,revision:revision(result.value) };
    });
  }
}
