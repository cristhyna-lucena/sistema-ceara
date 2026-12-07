import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { from, lastValueFrom } from 'rxjs';
import { Database } from './database';
import { AuthRequest } from './security';

@Injectable()
export class RequestAuditInterceptor implements NestInterceptor {
 constructor(private db: Database, private reflector: Reflector) {}
 intercept(context: ExecutionContext, next: CallHandler) {
  const req = context.switchToHttp().getRequest<AuthRequest>();
  if (!req.actor) return next.handle();
  const policy = this.reflector.getAllAndOverride<{ codes?: string[] }>('policy', [context.getHandler(), context.getClass()]);
  return from((async () => {
   const result = await lastValueFrom(next.handle());
   await this.db.auditEvent.create({ data: {
    actorId: req.actor!.id, effectiveUserId: req.actor!.id, action: 'api.request', result: 'SUCCESS', correlationId: req.requestId,
    metadata: { route: req.route?.path || 'unmatched', method: req.method, permissions: policy?.codes || [], purpose: 'Execução da operação autenticada solicitada' },
   } });
   return result;
  })());
 }
}
