import { Body, Controller, ForbiddenException, HttpCode, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { IsString, Matches } from 'class-validator';
import { Response } from 'express';
import { AuthRequest, hash, Public, token } from './security';
import { AuthService, LoginDto } from './auth';
import { Database } from './database';
import type { MobileCredentials } from '@ciptea/contracts';

class RefreshDto { @IsString() @Matches(/^mr_[A-Za-z0-9_-]{43}$/) refreshToken!: string; }
function nativeRequest(req: AuthRequest, res: Response) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  if (req.get('origin') || req.cookies?.ciptea_session || req.cookies?.ciptea_assisted || req.get('authorization')) throw new ForbiddenException('Use o acesso próprio desta plataforma.');
}
@Controller('auth/mobile')
export class MobileAuthController {
  constructor(private auth: AuthService, private db: Database) {}
  @Public() @Post('login') @HttpCode(200)
  async login(@Req() req: AuthRequest, @Res({passthrough:true}) res: Response, @Body() dto: LoginDto): Promise<MobileCredentials> {
    nativeRequest(req,res);
    const result=await this.auth.login(dto,true);
    if (!result?.refresh || !result.accessExpiresAt) throw new UnauthorizedException('Credenciais inválidas ou acesso indisponível.');
    return {tokenType:'Bearer',accessToken:result.raw,refreshToken:result.refresh,accessExpiresAt:result.accessExpiresAt.toISOString(),sessionExpiresAt:result.expiresAt.toISOString()};
  }
  @Public() @Post('refresh') @HttpCode(200)
  async refresh(@Req() req: AuthRequest, @Res({passthrough:true}) res: Response, @Body() dto: RefreshDto): Promise<MobileCredentials> {
    nativeRequest(req,res);
    const result=await this.db.$transaction(async tx => {
      const found=await tx.mobileRefreshToken.findUnique({where:{tokenHash:hash(dto.refreshToken)},include:{session:true}});
      if (!found) return null;
      // Same account-first lock order as password reset and account changes.
      await tx.$queryRaw`SELECT id FROM users WHERE id=${found.session.userId}::uuid FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM auth_sessions WHERE id=${found.sessionId}::uuid FOR UPDATE`;
      const current=await tx.mobileRefreshToken.findUniqueOrThrow({where:{id:found.id},include:{session:{include:{user:true}}}});
      const session=current.session, user=session.user;
      if (session.audience!=='MOBILE' || session.revokedAt || session.expiresAt<=new Date() || !user.active || user.context!=='CITIZEN' || !user.emailVerifiedAt || session.authzVersion!==user.authzVersion) return null;
      if (current.usedAt) {
        await tx.authSession.update({where:{id:session.id},data:{revokedAt:new Date()}});
        await tx.auditEvent.create({data:{actorId:user.id,action:'auth.mobile.refresh_reused',result:'DENIED',correlationId:req.requestId}});
        return null; // Commit revocation before replying 401.
      }
      const accessToken='ma_'+token(), refreshToken='mr_'+token();
      const accessExpiresAt=new Date(Math.min(Date.now()+15*60_000,session.expiresAt.getTime()));
      await tx.mobileRefreshToken.update({where:{id:current.id},data:{usedAt:new Date()}});
      await tx.authSession.update({where:{id:session.id},data:{tokenHash:hash(accessToken),accessExpiresAt,refreshTokens:{create:{tokenHash:hash(refreshToken)}}}});
      await tx.auditEvent.create({data:{actorId:user.id,action:'auth.mobile.refresh',result:'SUCCESS',correlationId:req.requestId}});
      return {tokenType:'Bearer' as const,accessToken,refreshToken,accessExpiresAt:accessExpiresAt.toISOString(),sessionExpiresAt:session.expiresAt.toISOString()};
    });
    if (!result) throw new UnauthorizedException('Sessão inválida ou expirada. Entre novamente.');
    return result;
  }
}
