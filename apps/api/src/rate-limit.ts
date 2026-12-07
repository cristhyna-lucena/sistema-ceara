import { CanActivate, ExecutionContext, HttpException, Injectable } from '@nestjs/common';
import { Database } from './database';
import { lookup } from './crypto';
@Injectable()
export class RateLimitGuard implements CanActivate {
 constructor(private db: Database) {}
 async canActivate(context: ExecutionContext) {
  const req = context.switchToHttp().getRequest();
  if(req.path.endsWith('/health/live') || req.path.endsWith('/health/ready')) return true;
  const minute=Math.floor(Date.now()/60000);
  const key=lookup(`${req.ip}:${minute}`, 'rate-limit');
  // Contador compartilhado entre processos. Sem armazenamento de IP bruto.
  const row=await this.db.rateLimit.upsert({where:{key},create:{key,count:1,expiresAt:new Date((minute+2)*60000)},update:{count:{increment:1}}});
  if(row.count>120) throw new HttpException('Limite de requisições excedido.',429);
  if(req.method==='POST' && /\/auth\/(login|mobile\/login|mobile\/refresh|register|forgot-password|reset-password|accept-invite|accept-family-invite|verify-email|mfa\/enroll|mfa\/verify|mfa\/recovery|step-up)$/.test(req.path)) {
   const loginKey=lookup(`${req.path}:${req.ip}:${minute}`, 'rate-limit');
   const login=await this.db.rateLimit.upsert({where:{key:loginKey},create:{key:loginKey,count:1,expiresAt:new Date((minute+2)*60000)},update:{count:{increment:1}}});
   if(login.count>10) throw new HttpException('Limite de tentativas excedido.',429);
  }
  return true;
 }
}
