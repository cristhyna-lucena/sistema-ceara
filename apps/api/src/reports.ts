import { BadRequestException, Body, Controller, ForbiddenException, Get, Injectable, Post, Query, Req, Res, UnprocessableEntityException } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { ApplicationStatus, BadgeStatus, CardStatus, Prisma } from '@prisma/client';
import { Response } from 'express';
import { randomUUID } from 'node:crypto';
import { Database } from './database';
import { Actor, AuthRequest, InternalOnly, Privileged, Require } from './security';
import { checkedActor, scopes } from './business-common';
import { applicationWhere } from './applications';
import { beneficiaryWhere } from './beneficiaries';
import { decrypt, encrypt } from './crypto';
import { ReportTable, reportWorkbook } from './report-workbook';
export class ReportQuery {
 @IsIn(['applications','cards','badges','audit']) kind='applications';
 @IsString() @MinLength(10) @MaxLength(250) purpose!:string;
 @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) from?:string;
 @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) to?:string;
 @IsOptional() @IsString() @MaxLength(30) status?:string;
 @IsOptional() @IsUUID('4') operatorId?:string;
 @IsOptional() @IsString() @MaxLength(100) action?:string;
 @IsIn(['true','false']) sensitive='false';
 @IsOptional() @Type(()=>Number) @IsInt() @Min(1) page=1;
 @IsOptional() @Type(()=>Number) @IsInt() @Min(1) @Max(100) limit=20;
}
export function reportPeriod(from?:string,to?:string){
 const parse=(s:string)=>{const d=new Date(s+'T00:00:00-03:00');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==s)throw new BadRequestException('Data inválida.');return d;};
 const start=from?parse(from):undefined,end=to?new Date(parse(to).getTime()+86400000):undefined;
 if(start&&end&&start>=end)throw new BadRequestException('Período inválido.');
 return { ...(start?{gte:start}:{}),...(end?{lt:end}:{}) };
}
const states:Record<string,string[]>={applications:Object.values(ApplicationStatus),cards:Object.values(CardStatus),badges:Object.values(BadgeStatus),audit:['SUCCESS','DENIED']};
const labels:Record<string,string>={DRAFT:'Rascunho',SUBMITTED:'Enviada',IN_REVIEW:'Em análise',NEEDS_COMPLEMENT:'Aguardando complemento',APPROVED:'Aprovada',REJECTED:'Não aprovada',ISSUED:'Emitida',PREPARING:'Em preparação',GENERATING:'Em geração',ACTIVE:'Ativa',REVOKED:'Revogada',REPLACED:'Substituída',REQUESTED:'Solicitado',IN_PRODUCTION:'Em produção',READY:'Disponível',DELIVERED:'Entregue',CANCELLED:'Cancelado',SUCCESS:'Concluída',DENIED:'Recusada'};
const displayDate=(date:Date|null|undefined)=>date?new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Fortaleza',dateStyle:'short',timeStyle:'short'}).format(date):null;
const auditScope=(actor:Actor,code:string):Prisma.AuditEventWhereInput=>scopes(actor,code).includes('MUNICIPAL')?{}:{OR:scopes(actor,code).filter(scope=>scope==='OWN').map(()=>({actorId:actor.id}))};
@Injectable()
export class ReportsService {
 constructor(private db:Database){}
 async run(req:AuthRequest,q:ReportQuery,exporting=false){
  if(q.purpose.trim().length<10)throw new BadRequestException('Informe a finalidade do relatório.');
  if(q.status&&!states[q.kind]?.includes(q.status))throw new BadRequestException('Situação incompatível com o relatório.');
  if(q.action&&q.kind!=='audit')throw new BadRequestException('Filtro de ação exclusivo da auditoria.');
  if(q.sensitive==='true'&&q.kind==='audit')throw new BadRequestException('Auditoria não exporta dados pessoais adicionais.');
  const period=reportPeriod(q.from,q.to),sensitive=q.sensitive==='true';
  return this.db.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM users WHERE id=${req.actor!.id}::uuid FOR SHARE`;
   await tx.$queryRaw`SELECT id FROM auth_sessions WHERE id=${req.actor!.sessionId}::uuid FOR SHARE`;
   const actor=await checkedActor(tx,req.actor!);
   const required=['reports.view',...(exporting?['reports.export_xlsx']:[]),...(sensitive?['reports.export_sensitive','beneficiaries.view_sensitive']:[])];
   const resource=q.kind==='applications'?'applications':q.kind==='cards'?'cards':q.kind==='badges'?'badges':'audit';
   required.push(resource+'.list');if(exporting&&q.kind==='audit')required.push('audit.export');if(exporting&&q.kind==='badges')required.push('badges.export');
   if(required.some(code=>!actor.grants.some(g=>g.code===code)))throw new ForbiddenException('Permissão insuficiente para este relatório.');
   if(q.kind==='badges'&&['badges.list',...(exporting?['badges.export']:[])].some(code=>!actor.grants.some(g=>g.code===code&&g.scope==='MUNICIPAL')))throw new ForbiddenException('Gestão de crachás exige competência municipal.');
   const appWhere:Prisma.ApplicationWhereInput={AND:[...required.filter(c=>!c.startsWith('beneficiaries.')).map(code=>applicationWhere(actor,code)),...(q.operatorId?[{assignedTo:q.operatorId}]:[]),...(sensitive?[{beneficiary:beneficiaryWhere(actor,'beneficiaries.view_sensitive',true)}]:[])]};
   const skip=exporting?0:(q.page-1)*q.limit,take=exporting?10001:q.limit;
   let total:number,groups:{status:string;count:number}[],table:ReportTable;
   const personSelect=sensitive?{id:true,fullNameEncrypted:true}:undefined;
   const name=(p:{id:string;fullNameEncrypted:string}|undefined)=>p?decrypt(p.fullNameEncrypted,`beneficiary:${p.id}:name`):null;
   if(q.kind==='applications'){
    const where:Prisma.ApplicationWhereInput={AND:[appWhere],createdAt:period,...(q.status?{status:q.status as ApplicationStatus}:{})};
    total=await tx.application.count({where});
    if(exporting&&total>10000)throw new UnprocessableEntityException('A exportação excede 10.000 registros. Refine os filtros.');
    const grouped=await tx.application.groupBy({by:['status'],where,_count:true});groups=grouped.map(g=>({status:g.status,count:g._count}));
    const rows=await tx.application.findMany({where,skip,take,orderBy:[{createdAt:'desc'},{id:'asc'}],select:{id:true,protocol:true,status:true,createdAt:true,submittedAt:true,assignedTo:true,...(sensitive?{beneficiary:{select:personSelect}}:{})}});
    table={columns:['Identificador','Protocolo','Situação','Cadastro','Envio','Operador responsável',...(sensitive?['Beneficiário']:[])],rows:rows.map(r=>[r.id,r.protocol,labels[r.status],displayDate(r.createdAt),displayDate(r.submittedAt),r.assignedTo,...(sensitive?[name((r as any).beneficiary)]:[])])};
   }else if(q.kind==='cards'){
    // Carteiras não têm createdAt; o período usa a data de emissão efetiva.
    const where:Prisma.CardWhereInput={application:appWhere,...(q.from||q.to?{issuedAt:period}:{}),...(q.status?{status:q.status as CardStatus}:{})};
    total=await tx.card.count({where});if(exporting&&total>10000)throw new UnprocessableEntityException('A exportação excede 10.000 registros. Refine os filtros.');
    groups=(await tx.card.groupBy({by:['status'],where,_count:true})).map(g=>({status:g.status,count:g._count}));
    const rows=await tx.card.findMany({where,skip,take,orderBy:[{number:'desc'},{id:'asc'}],select:{id:true,number:true,status:true,version:true,issuedAt:true,validUntil:true,...(sensitive?{beneficiary:{select:personSelect}}:{})}});
    table={columns:['Identificador','Número','Situação','Versão','Emissão','Validade',...(sensitive?['Beneficiário']:[])],rows:rows.map(r=>[r.id,r.number,labels[r.status],r.version,displayDate(r.issuedAt),r.validUntil?.toISOString().slice(0,10)||null,...(sensitive?[name((r as any).beneficiary)]:[])])};
   }else if(q.kind==='badges'){
    const where:Prisma.BadgeWhereInput={card:{application:appWhere},requestedAt:period,...(q.status?{status:q.status as BadgeStatus}:{})};
    total=await tx.badge.count({where});if(exporting&&total>10000)throw new UnprocessableEntityException('A exportação excede 10.000 registros. Refine os filtros.');
    groups=(await tx.badge.groupBy({by:['status'],where,_count:true})).map(g=>({status:g.status,count:g._count}));
    const rows=await tx.badge.findMany({where,skip,take,orderBy:[{requestedAt:'desc'},{id:'asc'}],select:{id:true,status:true,requestedAt:true,deliveredAt:true,card:{select:{number:true,...(sensitive?{beneficiary:{select:personSelect}}:{})}}}});
    table={columns:['Identificador','Número da carteira','Situação','Solicitação','Entrega',...(sensitive?['Beneficiário']:[])],rows:rows.map(r=>[r.id,r.card.number,labels[r.status],displayDate(r.requestedAt),displayDate(r.deliveredAt),...(sensitive?[name((r.card as any).beneficiary)]:[])])};
   }else{
    const where:Prisma.AuditEventWhereInput={AND:required.map(code=>auditScope(actor,code)),occurredAt:period,...(q.status?{result:q.status}:{}),...(q.operatorId?{actorId:q.operatorId}:{}),...(q.action?{action:q.action}:{})};
    total=await tx.auditEvent.count({where});if(exporting&&total>10000)throw new UnprocessableEntityException('A exportação excede 10.000 registros. Refine os filtros.');
    groups=(await tx.auditEvent.groupBy({by:['result'],where,_count:true})).map(g=>({status:g.result,count:g._count}));
    const rows=await tx.auditEvent.findMany({where,skip,take,orderBy:[{occurredAt:'desc'},{id:'asc'}],select:{id:true,occurredAt:true,actorId:true,effectiveUserId:true,action:true,result:true,entityType:true,entityId:true,correlationId:true}});
    table={columns:['Identificador','Data','Operador','Usuário efetivo','Ação','Resultado','Entidade','Registro','Correlação'],rows:rows.map(r=>[r.id,displayDate(r.occurredAt),r.actorId,r.effectiveUserId,r.action,labels[r.result]||r.result,r.entityType,r.entityId,r.correlationId])};
   }
   const generatedAt=new Date().toISOString();
   const filters={kind:q.kind,from:q.from||null,to:q.to||null,status:q.status||null,operatorId:q.operatorId||null,action:q.action||null,sensitive};
   const bytes=exporting?await reportWorkbook(table,{kind:q.kind,generatedAt,filters:JSON.stringify(filters),total,purpose:q.purpose.trim()}):undefined;
   const id=randomUUID();
   await tx.auditEvent.create({data:{id,actorId:actor.id,effectiveUserId:actor.id,action:exporting?(q.kind==='audit'?'audit.export':q.kind==='badges'?'badges.export':'reports.export_xlsx'):'reports.view',result:'SUCCESS',correlationId:req.requestId,metadata:{filters,total,returned:table.rows.length,purposeEncrypted:encrypt(q.purpose.trim(),`audit:${id}:purpose`)}}});
   return {...table,total,groups:groups.map(g=>({...g,label:labels[g.status]||g.status})),page:q.page,limit:q.limit,generatedAt,bytes};
  },{timeout:30000,maxWait:10000,isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
 }
}
@Controller('admin/reports') @InternalOnly() @Privileged()
export class ReportsController {
 constructor(private reports:ReportsService){}
 @Require('reports.view') @Post('query') async query(@Req() req:AuthRequest,@Body() q:ReportQuery,@Res({passthrough:true}) res:Response){res.set('Cache-Control','no-store');const {bytes,...result}=await this.reports.run(req,q);return result;}
 @Require('reports.view','reports.export_xlsx') @Post('export.xlsx') exportPost(@Req() req:AuthRequest,@Body() q:ReportQuery,@Res() res:Response){return this.send(req,q,res);}
 @Require('reports.view','reports.export_xlsx') @Get('export.xlsx') exportGet(@Req() req:AuthRequest,@Query() q:ReportQuery,@Res() res:Response){return this.send(req,q,res);}
 private async send(req:AuthRequest,q:ReportQuery,res:Response){const result=await this.reports.run(req,q,true);res.set({'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':`attachment; filename="relatorio-${q.kind}.xlsx"`,'Cache-Control':'no-store'});res.send(result.bytes);}
}
