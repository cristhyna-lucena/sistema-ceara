import { Body, ConflictException, Controller, ForbiddenException, HttpCode, Post, Req, UnprocessableEntityException } from '@nestjs/common';
import { ArrayMaxSize, ArrayUnique, IsArray, IsEmail, IsString, IsUUID, Length, MaxLength, MinLength } from 'class-validator';
import * as argon2 from 'argon2';
import { Database } from './database';
import { AuthRequest, hash, InternalOnly, MunicipalOnly, Privileged, Public, Require, token } from './security';
import { audit, checkedActor, currentLegal, requireScope } from './business-common';
import { enqueueEmail, requireMailConfiguration } from './mail';
import type { FamilyInviteInput, FamilyInviteResult, AcceptFamilyInviteInput } from '@ciptea/contracts';

class InviteFamilyDto implements FamilyInviteInput {
  @IsString() @MinLength(2) @MaxLength(160) name!: string;
  @IsEmail() @MaxLength(254) email!: string;
}
class AcceptFamilyDto implements AcceptFamilyInviteInput {
  @IsString() @Length(43,43) token!: string;
  @IsString() @MinLength(12) @MaxLength(128) password!: string;
  @IsArray() @ArrayMaxSize(2) @ArrayUnique() @IsUUID('4',{each:true}) legalVersionIds!: string[];
}
@Controller()
export class FamiliesController {
  constructor(private db: Database) {}
  @InternalOnly() @MunicipalOnly() @Privileged() @Require('users.invite_family') @Post('admin/families/invite')
  async invite(@Req() req: AuthRequest, @Body() dto: InviteFamilyDto): Promise<FamilyInviteResult> {
    requireMailConfiguration();
    const email=dto.email.trim().toLowerCase(), name=dto.name.trim();
    if (name.length<2) throw new UnprocessableEntityException('Informe o nome completo.');
    const passwordHash=await argon2.hash(token()+token(),{type:argon2.argon2id,memoryCost:65536,timeCost:3,parallelism:1});
    try { return await this.db.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(82736411)`;
      const actor=await checkedActor(tx,req.actor!); requireScope(actor,'users.invite_family','MUNICIPAL');
      let user=await tx.user.findUnique({where:{email}}); const existingAccount=!!user;
      if (user) {
        await tx.$queryRaw`SELECT id FROM users WHERE id=${user.id}::uuid FOR UPDATE`;
        user=await tx.user.findUniqueOrThrow({where:{id:user.id}});
        if (user.context!=='CITIZEN' || !user.active) throw new ConflictException('Conta existente requer atendimento pelo procedimento próprio.');
        if (user.emailVerifiedAt) {
          await enqueueEmail(tx,email,'Acesso à área da família',`Sua conta já existe. Entre com sua senha ou use a recuperação de acesso: ${process.env.WEB_ORIGIN}/login`);
          await audit(tx,actor,'users.invite_family.existing','User',user.id,req.requestId);
          return {id:user.id,invited:false,existingAccount:true};
        }
      }
      const legal=await currentLegal(tx);
      if (legal.length!==2) throw new UnprocessableEntityException('Publique os termos e a privacidade antes de convidar famílias.');
      const role=await tx.role.findUnique({where:{code:'CITIZEN'},include:{permissions:true}});
      if (!role?.active || role.protected || role.permissions.some(p=>p.scope!=='OWN')) throw new UnprocessableEntityException('Perfil cidadão indisponível ou com escopos inválidos.');
      if (!user) user=await tx.user.create({data:{email,name,passwordHash,context:'CITIZEN',roles:{create:{roleId:role.id,grantedBy:actor.id}}}});
      // Existing accounts keep their name, password, grants and beneficiary links.
      await tx.authToken.updateMany({where:{userId:user.id,kind:'INVITE',usedAt:null},data:{usedAt:new Date()}});
      const raw=token();
      await tx.authToken.create({data:{userId:user.id,kind:'INVITE',tokenHash:hash(raw),expiresAt:new Date(Date.now()+24*3600_000)}});
      await enqueueEmail(tx,email,'Convite para a área da família',`Ative sua conta e defina sua própria senha: ${process.env.WEB_ORIGIN}/aceitar-convite-familia#token=${raw}\nO convite expira em 24 horas. Não compartilhe este link.`);
      await audit(tx,actor,'users.invite_family','User',user.id,req.requestId);
      return {id:user.id,invited:true,existingAccount};
    }); } catch(error: any) {
      if(error?.code==='P2002') throw new ConflictException('Cadastro atualizado em outra operação. Tente novamente.');
      throw error;
    }
  }
  @Public() @Post('auth/accept-family-invite') @HttpCode(200)
  async accept(@Req() req: AuthRequest,@Body() dto: AcceptFamilyDto) {
    if (req.get('origin') && req.get('origin')!==process.env.WEB_ORIGIN) throw new ForbiddenException('Origem inválida.');
    const passwordHash=await argon2.hash(dto.password,{type:argon2.argon2id,memoryCost:65536,timeCost:3,parallelism:1});
    await this.db.$transaction(async tx => {
      const found=await tx.authToken.findUnique({where:{tokenHash:hash(dto.token)}});
      if (!found) throw new ForbiddenException('Convite inválido ou expirado.');
      await tx.$queryRaw`SELECT id FROM users WHERE id=${found.userId}::uuid FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM auth_tokens WHERE id=${found.id}::uuid FOR UPDATE`;
      const current=await tx.authToken.findUniqueOrThrow({where:{id:found.id},include:{user:true}});
      if (current.kind!=='INVITE' || current.usedAt || current.expiresAt<=new Date() || !current.user.active || current.user.context!=='CITIZEN' || current.user.emailVerifiedAt) throw new ForbiddenException('Convite inválido ou expirado.');
      const legal=await currentLegal(tx);
      if (legal.length!==2 || dto.legalVersionIds.length!==2 || legal.some(v=>!dto.legalVersionIds.includes(v.id))) throw new UnprocessableEntityException('Confirme os termos e a privacidade vigentes.');
      await tx.legalAcceptance.createMany({data:legal.map(v=>({userId:current.userId,legalVersionId:v.id})),skipDuplicates:true});
      await tx.authToken.updateMany({where:{userId:current.userId,usedAt:null},data:{usedAt:new Date()}});
      await tx.user.update({where:{id:current.userId},data:{passwordHash,emailVerifiedAt:new Date(),authzVersion:{increment:1}}});
      await tx.authSession.updateMany({where:{userId:current.userId,revokedAt:null},data:{revokedAt:new Date()}});
      await tx.impersonationSession.updateMany({where:{targetId:current.userId,endedAt:null},data:{endedAt:new Date(),endReason:'ACCOUNT_CHANGED'}});
      await tx.auditEvent.create({data:{actorId:current.userId,action:'auth.accept_family_invite',result:'SUCCESS',correlationId:req.requestId}});
    });
    return {accepted:true};
  }
}
