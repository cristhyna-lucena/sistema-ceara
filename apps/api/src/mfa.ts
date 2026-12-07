import { Body, Controller, ForbiddenException, Post, Req, UnauthorizedException } from '@nestjs/common';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';
import * as argon2 from 'argon2';
import { Database } from './database';
import { AuthRequest, Require } from './security';
import { encrypt, decrypt } from './crypto';
import { newTotpSecret, verifyTotp } from './totp';
import { checkedActor } from './business-common';
class EnrollDto {
 @IsString() @MinLength(1) @MaxLength(128) password!: string;
}
class VerifyDto {
 @IsString() @Matches(/^\d{6}$/) code!: string;
}
class StepUpDto extends VerifyDto {
 @IsString() @MinLength(1) @MaxLength(128) password!: string;
}
@Controller('auth')
export class MfaController {
 constructor(private db: Database) {}
 @Require() @Post('mfa/enroll')
 async enroll(@Req() req: AuthRequest,@Body() dto: EnrollDto) {
  const user=await this.db.user.findUniqueOrThrow({where:{id:req.actor!.id}});
  if(!await argon2.verify(user.passwordHash,dto.password))throw new UnauthorizedException('Credenciais inválidas.');
  const secret=newTotpSecret();
  await this.db.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id}::uuid FOR UPDATE`;
   await checkedActor(tx,req.actor!);
   if((await tx.user.findUniqueOrThrow({where:{id:user.id}})).passwordHash!==user.passwordHash)throw new UnauthorizedException('Sessão alterada. Autentique novamente.');
   if(await tx.mfaCredential.findFirst({where:{userId:user.id,revokedAt:null,enabledAt:{not:null}}})) throw new ForbiddenException('MFA já configurado.');
   await tx.mfaCredential.updateMany({where:{userId:user.id,revokedAt:null},data:{revokedAt:new Date()}});
   await tx.mfaCredential.create({data:{userId:user.id,secretEncrypted:encrypt(secret,`mfa:${user.id}`)}});
   await tx.auditEvent.create({data:{actorId:user.id,action:'mfa.enroll',result:'SUCCESS',correlationId:req.requestId}});
  });
  return { provisionUri:`otpauth://totp/${encodeURIComponent('CIPTEA Ibiapina:'+user.email)}?secret=${secret}&issuer=CIPTEA%20Ibiapina&algorithm=SHA1&digits=6&period=30` };
 }
 @Require() @Post('mfa/verify')
 async verify(@Req() req: AuthRequest,@Body() dto: VerifyDto){return this.check(req,dto.code,false);}
 @Require() @Post('step-up')
 async stepUp(@Req() req: AuthRequest,@Body() dto: StepUpDto){
  const user=await this.db.user.findUniqueOrThrow({where:{id:req.actor!.id}});
  if(!await argon2.verify(user.passwordHash,dto.password))throw new UnauthorizedException('Credenciais inválidas.');
  return this.check(req,dto.code,true,user.passwordHash);
 }
 private async check(req: AuthRequest, code: string, stepUp: boolean, expectedPasswordHash?: string){
  const result=await this.db.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM users WHERE id = ${req.actor!.id}::uuid FOR UPDATE`;
   await checkedActor(tx,req.actor!);
   if(expectedPasswordHash&&(await tx.user.findUniqueOrThrow({where:{id:req.actor!.id}})).passwordHash!==expectedPasswordHash)return null;
   const minute=Math.floor(Date.now()/60000);
   const limit=await tx.rateLimit.upsert({where:{key:`mfa:${req.actor!.id}:${minute}`},create:{key:`mfa:${req.actor!.id}:${minute}`,count:1,expiresAt:new Date((minute+2)*60000)},update:{count:{increment:1}}});
   if(limit.count>5)return null;
   const credential=await tx.mfaCredential.findFirst({where:{userId:req.actor!.id,revokedAt:null},orderBy:{createdAt:'desc'}});
   const session=await tx.authSession.findUniqueOrThrow({where:{id:req.actor!.sessionId}});
   if(session.revokedAt||session.expiresAt<=new Date())return null;
   if(!credential || (!credential.enabledAt&&credential.createdAt.getTime()<Date.now()-10*60_000))return null;
   const step=verifyTotp(decrypt(credential.secretEncrypted,`mfa:${req.actor!.id}`),code,credential.lastAcceptedStep);
   if(step===null){await tx.auditEvent.create({data:{actorId:req.actor!.id,action:'mfa.verify',result:'DENIED',correlationId:req.requestId}});return null;}
   await tx.mfaCredential.update({where:{id:credential.id},data:{enabledAt:credential.enabledAt||new Date(),lastAcceptedStep:step}});
   await tx.authSession.update({where:{id:session.id},data:{mfaVerifiedAt:new Date(),...(stepUp?{stepUpAt:new Date()}:{})}});
   await tx.auditEvent.create({data:{actorId:req.actor!.id,action:stepUp?'auth.step_up':'mfa.verify',result:'SUCCESS',correlationId:req.requestId}});
   return {verified:true};
  });
  if(!result)throw new UnauthorizedException('Segundo fator inválido ou expirado.');return result;
 }
}
