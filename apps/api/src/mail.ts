import { Injectable, OnModuleDestroy, OnModuleInit, ServiceUnavailableException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import nodemailer from 'nodemailer';
import { Database } from './database';
import { decrypt, encrypt } from './crypto';

export function requireMailConfiguration() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_FROM) throw new ServiceUnavailableException('Envio de e-mail ainda não configurado.');
}
export async function enqueueEmail(tx: Prisma.TransactionClient, recipient: string, subject: string, body: string) {
  const id = randomUUID();
  await tx.outboundEmail.create({ data: { id, recipientEncrypted: encrypt(recipient, `mail:${id}:recipient`), bodyEncrypted: encrypt(body, `mail:${id}:body`), subject } });
  await tx.job.create({ data: { kind: 'SEND_EMAIL', dedupeKey: `mail:${id}`, payload: { messageId: id } } });
}
@Injectable()
export class MailWorker implements OnModuleInit, OnModuleDestroy {
  private timer?: ReturnType<typeof setInterval>;
  private pending?: Promise<void>;
  constructor(private db: Database) {}
  onModuleInit() {
    if (!process.env.SMTP_HOST) return;
    this.timer = setInterval(() => {
      if (!this.pending) this.pending = this.tick().catch(() => { console.error('Falha operacional no worker de e-mail.'); }).finally(() => { this.pending = undefined; });
    }, 1500);
    this.timer.unref();
  }
  async onModuleDestroy() { if (this.timer) clearInterval(this.timer); await this.pending; }
  async tick() {
    const jobs = await this.db.$queryRaw<Array<{ id: string; attempts: number; payload: Prisma.JsonValue }>>`
      UPDATE jobs SET status='RUNNING', attempts=attempts+1, lease_until=now()+interval '90 seconds'
      WHERE id=(SELECT id FROM jobs WHERE kind='SEND_EMAIL' AND attempts < 5
        AND ((status='PENDING' AND next_run_at<=now()) OR (status='RUNNING' AND lease_until<now()))
        ORDER BY next_run_at FOR UPDATE SKIP LOCKED LIMIT 1)
      RETURNING id, attempts, payload`;
    const job = jobs[0]; if (!job) return;
    const messageId = (job.payload as { messageId: string }).messageId;
    try {
      const message = await this.db.outboundEmail.findUniqueOrThrow({ where: { id: messageId } });
      if (!message.sentAt) {
        const transport = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587), secure: process.env.SMTP_SECURE === 'true', requireTLS: process.env.SMTP_REQUIRE_TLS === 'true',
          auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
          connectionTimeout: 10000, socketTimeout: 15000, logger: false, debug: false });
        await transport.sendMail({ from: process.env.SMTP_FROM, to: decrypt(message.recipientEncrypted, `mail:${message.id}:recipient`), subject: message.subject,
          text: decrypt(message.bodyEncrypted, `mail:${message.id}:body`), messageId: `<${message.id}@ciptea.local>` });
      }
      await this.db.$transaction([
        this.db.outboundEmail.update({ where: { id: messageId }, data: { sentAt: new Date() } }),
        this.db.job.update({ where: { id: job.id }, data: { status: 'SUCCEEDED', leaseUntil: null, lastError: null } }),
      ]);
    } catch {
      // Nunca persistir respostas do provedor, destinatários ou tokens no log do job.
      await this.db.job.update({ where: { id: job.id }, data: { status: job.attempts >= 5 ? 'FAILED' : 'PENDING', leaseUntil: null, nextRunAt: new Date(Date.now() + Math.min(3600, 2 ** job.attempts * 15) * 1000), lastError: 'EMAIL_DELIVERY_FAILED' } });
    }
  }
}
