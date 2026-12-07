import {LinkReviewController} from './link-review';
import {CardLifecycleController} from './card-lifecycle';
import {PushController,PushWorker} from './push';
import 'reflect-metadata';
import './config';
import { Catch, Controller, ExceptionFilter, ArgumentsHost, Get, HttpException, Module, ValidationPipe } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR, NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { Request, Response, NextFunction } from 'express';
import { SuperadminController } from './superadmin';
import { AccessControlController } from './access-control';
import { MfaController } from './mfa';
import { MfaRecoveryController, MfaRecoveryPolicyController } from './mfa-recovery';
import { configuration } from './config';
import { Database } from './database';
import { RateLimitGuard } from './rate-limit';
import { AuthController, AuthService } from './auth';
import { MobileAuthController } from './mobile-auth';
import { FamiliesController } from './families';
import { PolicyGuard, Public } from './security';
import { AccountsController } from './accounts';
import { LegalController } from './legal';
import { MailWorker } from './mail';
import { BeneficiariesController, BeneficiariesService } from './beneficiaries';
import { ApplicationsController, ApplicationsService, ReviewController } from './applications';
import { MunicipalPolicyController, MunicipalPolicyService } from './municipal-policy';
import { DocumentTypesController } from './document-types';
import { NotificationsController } from './notifications';
import { PrivateStorage } from './storage';
import { FilesController, FilesService, FileScanWorker } from './files';
import { RequestAuditInterceptor } from './request-audit';
import { CardOperationsController,CardsController, CardsService, CardIssueWorker, VerificationController } from './cards';
import { CardTemplatesController } from './card-templates';
import { BadgesController } from './badges';
import { UsersController, InvitationController } from './users';
import { AssistedController, AssistedPolicyController } from './assisted';
import { verifyAssisted } from './assisted-token';
import { ReportsController, ReportsService } from './reports';
@Catch()
class Errors implements ExceptionFilter {
 constructor(private db: Database) {}
 async catch(error: unknown, host: ArgumentsHost) {
  const ctx = host.switchToHttp(); const req = ctx.getRequest(); const res = ctx.getResponse<Response>();
  const status = error instanceof HttpException ? error.getStatus() : error instanceof Prisma.PrismaClientKnownRequestError ? error.code==='P2002'?409:error.code==='P2025'?404:500 : 500;
  const data = error instanceof HttpException ? error.getResponse() : null;
  let assisted; try { if(req.cookies?.ciptea_assisted) assisted=verifyAssisted(req.cookies.ciptea_assisted,true); } catch {}
  if(status===401&&req.cookies?.ciptea_assisted){
   res.clearCookie('ciptea_assisted',{path:'/api/v1'});
   if(assisted)await this.db.impersonationSession.updateMany({where:{id:assisted.impersonation_id,actorId:assisted.actor_id,targetId:assisted.sub,parentSessionId:assisted.sid,endedAt:null},data:{endedAt:new Date(),endReason:'SESSION_INVALID_OR_EXPIRED'}}).catch(()=>console.error('Falha ao encerrar acesso assistido inválido.'));
  }
  if (status >= 400) {
   await this.db.auditEvent.create({ data: { actorId: assisted?.actor_id || req.actor?.id, effectiveUserId: assisted?.sub, impersonationId: assisted?.impersonation_id, action: [401, 403, 404].includes(status) ? 'access.denied' : 'request.failed', result: 'DENIED', correlationId: req.requestId, metadata: { route: req.route?.path || 'unmatched', method: req.method, status } } }).catch(() => { console.error('Falha ao registrar recusa de acesso.'); });
  }
  if (status === 500) console.error('Erro interno de requisição', req.requestId);
  if (res.headersSent) return;
  res.status(status).json({ code: `HTTP_${status}`, message: status === 500 ? 'Erro interno.' : typeof data === 'string' ? data : (data as any)?.message || (status===409?'Conflito de registro.':status===404?'Registro não encontrado.':'Requisição inválida.'), fieldErrors: status===400 && typeof data==='object' ? (data as any)?.message : undefined, requestId: req.requestId });
 }
}
@Controller('health')
class Health {
 constructor(private db: Database) {}
 @Public() @Get('live') live() { return { status: 'ok' }; }
 @Public() @Get('ready') async ready() { await this.db.$queryRaw`SELECT 1`; return { status: 'ok' }; }
}
@Module({ controllers: [CardOperationsController,LinkReviewController,CardLifecycleController,PushController,MobileAuthController, FamiliesController, ReportsController, AssistedController, AssistedPolicyController, AuthController, AccountsController, LegalController, BeneficiariesController, ApplicationsController, ReviewController, MunicipalPolicyController, DocumentTypesController, NotificationsController, FilesController, MfaController, MfaRecoveryController, MfaRecoveryPolicyController, AccessControlController, SuperadminController, CardsController, CardTemplatesController, BadgesController, UsersController, InvitationController, VerificationController, Health], providers: [PushWorker,ReportsService, Database, AuthService, MailWorker, PrivateStorage, FilesService, FileScanWorker, CardsService, CardIssueWorker, BeneficiariesService, ApplicationsService, MunicipalPolicyService, { provide: APP_GUARD, useClass: RateLimitGuard }, { provide: APP_GUARD, useClass: PolicyGuard }, { provide: APP_INTERCEPTOR, useClass: RequestAuditInterceptor }] })
export class AppModule {}
export async function createApp() {
 const cfg = configuration();
 process.env.WEB_ORIGIN = cfg.origin;
 const app = await NestFactory.create(AppModule, { logger: process.env.NODE_ENV === 'test' ? false : ['log', 'warn', 'error'] });
 app.use(helmet()); app.use(cookieParser());
 app.use((req: Request,res: Response,next: NextFunction)=>{if(req.get('authorization') || req.path.startsWith('/api/v1/auth/'))res.setHeader('Cache-Control','no-store');next();});
 app.use((req: Request & { requestId?: string }, res: Response, next: NextFunction) => { req.requestId = randomUUID(); res.setHeader('x-request-id', req.requestId); next(); });
 app.enableCors({ origin: cfg.origin, credentials: true });
 app.setGlobalPrefix('api/v1');
 app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
 app.useGlobalFilters(new Errors(app.get(Database)));
 app.enableShutdownHooks();
 if (!cfg.production) SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('CIPTEA Ibiapina').setVersion('0.1.0').build()));
 return app;
}
if(require.main===module) createApp().then(app=>app.listen(configuration().port,'127.0.0.1')).catch(() => { console.error('Não foi possível iniciar a API. Verifique configuração e banco de dados.'); process.exit(1); });
