import { Body, ConflictException, Controller, ForbiddenException, HttpCode, Post, Req, UnauthorizedException, UnprocessableEntityException } from '@nestjs/common';
import { ArrayUnique, IsArray, IsEmail, IsString, IsUUID, Length, MaxLength, MinLength } from 'class-validator';
import { randomUUID } from 'node:crypto';
import * as argon2 from 'argon2';
import { Database } from './database';
import { AuthRequest, hash, Public, token } from './security';
import { currentLegal } from './business-common';
import { enqueueEmail, requireMailConfiguration } from './mail';
class RegisterDto {
  @IsString() @MinLength(2) @MaxLength(160) name!: string;
  @IsEmail() @MaxLength(254) email!: string;
  @IsString() @MinLength(12) @MaxLength(128) password!: string;
  @IsArray() @ArrayUnique() @IsUUID('4', { each: true }) legalVersionIds!: string[];
}
class EmailDto { @IsEmail() @MaxLength(254) email!: string; }
class TokenDto { @IsString() @Length(43, 43) token!: string; }
class ResetDto extends TokenDto { @IsString() @MinLength(12) @MaxLength(128) password!: string; }
const neutral = { message: 'Se os dados permitirem, enviaremos as instruções para o e-mail informado.' };
const passwordHash = (password: string) => argon2.hash(password, { type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 1 });
function checkOrigin(req: AuthRequest) {
  if (req.get('origin') && req.get('origin') !== process.env.WEB_ORIGIN) throw new ForbiddenException('Origem inválida.');
}
@Controller('auth')
export class AccountsController {
  constructor(private db: Database) {}
  @Public() @Post('register') @HttpCode(202)
  async register(@Req() req: AuthRequest, @Body() dto: RegisterDto) {
    checkOrigin(req); requireMailConfiguration();
    const email = dto.email.trim().toLowerCase(); const encryptedPassword = await passwordHash(dto.password);
    try {
      await this.db.$transaction(async tx => {
        const legal = await currentLegal(tx);
        if (legal.length !== 2 || dto.legalVersionIds.length !== 2 || legal.some(v => !dto.legalVersionIds.includes(v.id))) throw new UnprocessableEntityException('Termos e política de privacidade vigentes precisam ser confirmados.');
        if (await tx.user.findUnique({ where: { email } })) return;
        const role = await tx.role.findUnique({ where: { code: 'CITIZEN', active: true } });
        if (!role) throw new UnprocessableEntityException('Cadastro cidadão ainda não configurado.');
        const user = await tx.user.create({ data: { email, name: dto.name.trim(), passwordHash: encryptedPassword, context: 'CITIZEN' } });
        await tx.userRole.create({ data: { userId: user.id, roleId: role.id } });
        await tx.legalAcceptance.createMany({ data: legal.map(v => ({ userId: user.id, legalVersionId: v.id })) });
        const secret = token();
        await tx.authToken.create({ data: { userId: user.id, kind: 'VERIFY_EMAIL', tokenHash: hash(secret), expiresAt: new Date(Date.now() + 24 * 3600_000) } });
        await enqueueEmail(tx, email, 'Confirme seu cadastro', `Para confirmar seu e-mail, acesse: ${process.env.WEB_ORIGIN}/confirmar-email#token=${secret}\nEste link expira em 24 horas.`);
        await tx.auditEvent.create({ data: { actorId: user.id, action: 'auth.register', result: 'SUCCESS', correlationId: req.requestId } });
      });
    } catch (error: any) { if (error?.code !== 'P2002') throw error; }
    return neutral;
  }
  @Public() @Post('verify-email') @HttpCode(200)
  async verify(@Body() dto: TokenDto, @Req() req: AuthRequest) {
    checkOrigin(req);
    await this.db.$transaction(async tx => {
      const record = await tx.authToken.findUnique({ where: { tokenHash: hash(dto.token) } });
      if (!record) throw new UnauthorizedException('Link inválido ou expirado.');
      await tx.$queryRaw`SELECT id FROM auth_tokens WHERE id=${record.id}::uuid FOR UPDATE`;
      const current = await tx.authToken.findUniqueOrThrow({ where: { id: record.id }, include: { user: true } });
      if (current.kind !== 'VERIFY_EMAIL' || current.usedAt || current.expiresAt <= new Date() || !current.user.active) throw new UnauthorizedException('Link inválido ou expirado.');
      await tx.authToken.update({ where: { id: current.id }, data: { usedAt: new Date() } });
      await tx.user.update({ where: { id: current.userId }, data: { emailVerifiedAt: new Date() } });
      await tx.auditEvent.create({ data: { actorId: current.userId, action: 'auth.verify_email', result: 'SUCCESS', correlationId: req.requestId } });
    });
    return { verified: true };
  }
  @Public() @Post('forgot-password') @HttpCode(202)
  async forgot(@Body() dto: EmailDto, @Req() req: AuthRequest) {
    checkOrigin(req); requireMailConfiguration();
    await this.db.$transaction(async tx => {
      const user = await tx.user.findUnique({ where: { email: dto.email.trim().toLowerCase() } });
      if (!user?.active) return;
      await tx.$queryRaw`SELECT id FROM users WHERE id=${user.id}::uuid FOR UPDATE`;
      await tx.authToken.updateMany({ where: { userId: user.id, kind: 'RESET_PASSWORD', usedAt: null }, data: { usedAt: new Date() } });
      const secret = token();
      await tx.authToken.create({ data: { userId: user.id, kind: 'RESET_PASSWORD', tokenHash: hash(secret), expiresAt: new Date(Date.now() + 30 * 60_000) } });
      await enqueueEmail(tx, user.email, 'Recuperação de acesso', `Para redefinir sua senha, acesse: ${process.env.WEB_ORIGIN}/redefinir-senha#token=${secret}\nEste link expira em 30 minutos. Se não solicitou, ignore esta mensagem.`);
    }); return neutral;
  }
  @Public() @Post('reset-password') @HttpCode(200)
  async reset(@Body() dto: ResetDto, @Req() req: AuthRequest) {
    checkOrigin(req); const encryptedPassword = await passwordHash(dto.password);
    await this.db.$transaction(async tx => {
      const record = await tx.authToken.findUnique({ where: { tokenHash: hash(dto.token) } });
      if (!record) throw new UnauthorizedException('Link inválido ou expirado.');
      await tx.$queryRaw`SELECT id FROM users WHERE id=${record.userId}::uuid FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM auth_tokens WHERE id=${record.id}::uuid FOR UPDATE`;
      const current = await tx.authToken.findUniqueOrThrow({ where: { id: record.id }, include: { user: true } });
      if (current.kind !== 'RESET_PASSWORD' || current.usedAt || current.expiresAt <= new Date() || !current.user.active) throw new UnauthorizedException('Link inválido ou expirado.');
      await tx.user.update({ where: { id: current.userId }, data: { passwordHash: encryptedPassword, failedAttempts: 0, lockedUntil: null, authzVersion: { increment: 1 } } });
      await tx.authToken.updateMany({ where: { userId: current.userId, kind: 'RESET_PASSWORD', usedAt: null }, data: { usedAt: new Date() } });
      await tx.authSession.updateMany({ where: { userId: current.userId, revokedAt: null }, data: { revokedAt: new Date() } });
      await tx.impersonationSession.updateMany({ where: { endedAt: null, OR: [{ actorId: current.userId }, { targetId: current.userId }] }, data: { endedAt: new Date(), endReason: 'PASSWORD_RESET' } });
      await tx.auditEvent.create({ data: { actorId: current.userId, action: 'auth.reset_password', result: 'SUCCESS', correlationId: req.requestId } });
    }); return { success: true };
  }
}
