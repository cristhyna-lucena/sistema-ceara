import { Body, ConflictException,Controller, Get,NotFoundException, Param, ParseUUIDPipe, Patch, Post,Query, Req } from '@nestjs/common';
import { IsArray, IsBoolean,IsIn, IsInt,IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ArrayMinSize, ArrayUnique } from 'class-validator';
import type {DocumentType} from '@prisma/client';
import { Database } from './database';
import { AuthRequest, InternalOnly, Privileged, Require } from './security';
import { audit, checkedActor,PageQuery, requireScope } from './business-common';
import {lookup} from './crypto';
class DocumentPage extends PageQuery { @IsOptional() @IsIn(['active','inactive','all']) status:'active'|'inactive'|'all'='all'; }
class DocumentRevision { @IsString() @Matches(/^[a-f0-9]{64}$/) revision!:string; }
function documentSummary(row:DocumentType){const data={id:row.id,code:row.code,label:row.label,required:row.required,active:row.active,allowedMimes:row.allowedMimes,maxBytes:Number(row.maxBytes)};return {...data,revision:lookup(JSON.stringify(data),'document-type-edit')};}
class DocumentTypeDto {
  @IsString() @Matches(/^[A-Z][A-Z0-9_]{1,49}$/) code!: string;
  @IsString() @MinLength(2) @MaxLength(150) label!: string;
  @IsBoolean() required!: boolean;
  @IsArray() @ArrayMinSize(1) @ArrayUnique() @Matches(/^(application\/pdf|image\/(jpeg|png))$/, { each: true }) allowedMimes!: string[];
  @IsInt() @Min(1) @Max(20971520) maxBytes!: number;
  @IsOptional() @Matches(/^[a-f0-9]{64}$/) revision?:string;
}
@Controller()
export class DocumentTypesController {
  constructor(private db: Database) {}
  @Require('document_types.list') @Get('document-types')
  list() { return this.db.documentType.findMany({ where: { active: true }, orderBy: { label: 'asc' }, select: { id: true, code: true, label: true, required: true, allowedMimes: true, maxBytes: true } }).then(rows => rows.map(r => ({ ...r, maxBytes: Number(r.maxBytes) }))); }
  @InternalOnly() @Privileged() @Require('document_types.list') @Get('admin/document-types')
  async administration(@Req() req:AuthRequest,@Query() page:DocumentPage){requireScope(req.actor!,'document_types.list','MUNICIPAL');return (await this.db.documentType.findMany({where:page.status==='all'?{}:{active:page.status==='active'},orderBy:[{label:'asc'},{id:'asc'}],take:page.limit,skip:(page.page-1)*page.limit})).map(documentSummary);}
  @InternalOnly() @Privileged() @Require('document_types.create') @Post('admin/document-types')
  create(@Req() req: AuthRequest, @Body() dto: DocumentTypeDto) { return this.save(req, dto); }
  @InternalOnly() @Privileged() @Require('document_types.edit') @Patch('admin/document-types/:id')
  edit(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string, @Body() dto: DocumentTypeDto) { return this.save(req, dto, id); }
  @InternalOnly() @Privileged() @Require('document_types.deactivate') @Post('admin/document-types/:id/deactivate')
  deactivate(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string,@Body() dto:DocumentRevision){return this.db.$transaction(async tx=>{
    const actor=await checkedActor(tx,req.actor!);requireScope(actor,'document_types.deactivate','MUNICIPAL');await tx.$executeRaw`SELECT pg_advisory_xact_lock(730104)`;
    const row=await tx.documentType.findUnique({where:{id}});if(!row)throw new NotFoundException();if(documentSummary(row).revision!==dto.revision||!row.active)throw new ConflictException('Documento alterado ou já inativo. Atualize a lista.');
    const policy=(await tx.setting.findUnique({where:{key:'issuance.policy'}}))?.value as {approved?:boolean;photoDocumentTypeId?:string}|undefined;
    if(policy?.approved&&policy.photoDocumentTypeId===id)throw new ConflictException('Este tipo é a foto de uma regra homologada. Atualize ou desabilite a regra antes de desativá-lo.');
    const result=await tx.documentType.update({where:{id},data:{active:false}});await audit(tx,actor,'document_types.deactivate','DocumentType',id,req.requestId);return documentSummary(result);
  });}
  private async save(req: AuthRequest, dto: DocumentTypeDto, id?: string) {
    try{return await this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!); const action = id ? 'document_types.edit' : 'document_types.create'; requireScope(actor, action, 'MUNICIPAL');
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(730104)`;
      if(dto.label.trim().length<2)throw new ConflictException('Informe um nome de documento válido.');
      const previous=id?await tx.documentType.findUnique({where:{id}}):null;if(id&&!previous)throw new NotFoundException();
      if(previous&&dto.revision&&documentSummary(previous).revision!==dto.revision)throw new ConflictException('Documento alterado por outra operação. Recarregue antes de salvar.');
      const policy=(await tx.setting.findUnique({where:{key:'issuance.policy'}}))?.value as {approved?:boolean;photoDocumentTypeId?:string}|undefined;
      if(id&&policy?.approved&&policy.photoDocumentTypeId===id&&!dto.allowedMimes.some(m=>m.startsWith('image/')))throw new ConflictException('O tipo de foto da regra homologada precisa continuar aceitando imagens.');
      const data = { code: dto.code, label: dto.label.trim(), required: dto.required, allowedMimes: dto.allowedMimes, maxBytes: BigInt(dto.maxBytes) };
      const row = id ? await tx.documentType.update({ where: { id }, data }) : await tx.documentType.create({ data });
      await tx.auditEvent.create({data:{actorId:actor.id,action,entityType:'DocumentType',entityId:row.id,result:'SUCCESS',correlationId:req.requestId,metadata:{before:previous?documentSummary(previous):null,after:documentSummary(row)}}});return documentSummary(row);
    });}catch(error:any){if(error?.code==='P2002')throw new ConflictException('Já existe um documento com este código.');throw error;}
  }
}
