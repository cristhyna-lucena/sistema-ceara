import { Body, ConflictException,Controller, Get, Post,Query, Req, UnprocessableEntityException } from '@nestjs/common';
import { ArrayUnique, IsArray, IsIn,IsInt,IsOptional, IsString, IsUUID,Max, MaxLength,Min, MinLength } from 'class-validator';
import { Database } from './database';
import { AuthRequest, hash, InternalOnly, Privileged, Public, Require } from './security';
import { cleanLegalHtml, legalPlainText } from './legal-html';
import { audit, checkedActor, currentLegal,PageQuery, requireScope } from './business-common';
class AcceptanceDto { @IsArray() @ArrayUnique() @IsUUID('4', { each: true }) legalVersionIds!: string[]; }
class PublishDto {
  @IsIn(['TERMS', 'PRIVACY']) kind!: 'TERMS' | 'PRIVACY';
  @IsString() @MinLength(20) @MaxLength(300000) content!: string;
  @IsOptional() @IsIn(['TEXT', 'HTML']) format?: 'TEXT' | 'HTML';
  @IsOptional() @IsInt() @Min(0) @Max(2147483646) baseVersion?:number;
}
class LegalPage extends PageQuery { @IsOptional() @IsIn(['TERMS','PRIVACY']) kind?:'TERMS'|'PRIVACY'; }
@Controller()
export class LegalController {
  constructor(private db: Database) {}
  @Public() @Get('legal/current') async current() { return currentLegal(this.db); }
  @InternalOnly() @Privileged() @Require('legal.view') @Get('admin/legal')
  async history(@Req() req:AuthRequest,@Query() page:LegalPage){requireScope(req.actor!,'legal.view','MUNICIPAL');return this.db.legalVersion.findMany({where:page.kind?{kind:page.kind}:{},orderBy:[{publishedAt:'desc'},{id:'asc'}],take:page.limit,skip:(page.page-1)*page.limit});}
  @Require('legal.accept') @Post('legal/acceptances')
  async accept(@Req() req: AuthRequest, @Body() dto: AcceptanceDto) {
    return this.db.$transaction(async tx => {
      const actor = await checkedActor(tx, req.actor!); const current = await currentLegal(tx);
      if (current.length !== 2 || dto.legalVersionIds.length !== 2 || current.some(v => !dto.legalVersionIds.includes(v.id))) throw new UnprocessableEntityException('Confirme as duas versões vigentes.');
      await tx.legalAcceptance.createMany({ data: current.map(v => ({ userId: actor.id, legalVersionId: v.id })), skipDuplicates: true });
      await audit(tx, actor, 'legal.accept', 'User', actor.id, req.requestId, 'Registro de aceite e ciência dos documentos vigentes');
      return { success: true };
    });
  }
  @InternalOnly() @Privileged() @Require('legal.publish') @Post('admin/legal')
  async publish(@Req() req: AuthRequest, @Body() dto: PublishDto) {
    return this.db.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(82736412)`;
      const actor = await checkedActor(tx, req.actor!); requireScope(actor, 'legal.publish', 'MUNICIPAL');
      const previous = await tx.legalVersion.findFirst({ where: { kind: dto.kind }, orderBy: { version: 'desc' } });
      if(dto.baseVersion!==undefined&&dto.baseVersion!==(previous?.version||0))throw new ConflictException('Uma nova versão foi publicada. Recarregue e revise o texto antes de publicar.');
      const format = dto.format || 'TEXT';
      const content = format === 'HTML' ? cleanLegalHtml(dto.content) : dto.content;
      const plain = format === 'HTML' ? legalPlainText(content) : content;
      if(plain.trim().length<20)throw new UnprocessableEntityException('Informe o texto aprovado completo.');
      if(plain.length>100000)throw new UnprocessableEntityException('O texto passou do limite de 100 mil caracteres.');
      if(previous?.sha256===hash(content))throw new ConflictException('Este conteúdo já é a versão mais recente.');
      const version = await tx.legalVersion.create({ data: { kind: dto.kind, version: (previous?.version || 0) + 1, content, format, sha256: hash(content), publishedAt: new Date() } });
      await audit(tx, actor, 'legal.publish', 'LegalVersion', version.id, req.requestId); return version;
    });
  }
}
