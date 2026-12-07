import { Injectable, OnModuleDestroy, OnModuleInit, ServiceUnavailableException } from '@nestjs/common';
import { S3Client, HeadBucketCommand, CreateBucketCommand, GetBucketPolicyCommand, GetBucketAclCommand, GetBucketWebsiteCommand, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'node:crypto';
import { decryptBytes, encryptBytes } from './crypto';

// Interface S3 compatível com MinIO. Nenhum provedor externo é ativado automaticamente.
@Injectable()
export class PrivateStorage implements OnModuleInit, OnModuleDestroy {
 private client?: S3Client;
 private ready = false;
 private bucket = process.env.S3_BUCKET || 'ciptea-private';
 async onModuleInit() {
  if (!process.env.S3_ENDPOINT) return;
  try {
   const endpoint = new URL(process.env.S3_ENDPOINT);
   if (!['http:', 'https:'].includes(endpoint.protocol)) throw new Error('Endpoint inválido.');
   const local = ['localhost', '127.0.0.1', '::1'].includes(endpoint.hostname);
   if (!local && endpoint.protocol !== 'https:') throw new Error('TLS obrigatório para storage remoto.');
   const region = process.env.S3_REGION || 'us-east-1';
   this.client = new S3Client({ endpoint: endpoint.toString(), region, forcePathStyle: true,
    credentials: { accessKeyId: process.env.S3_ACCESS_KEY!, secretAccessKey: process.env.S3_SECRET_KEY! },
    requestHandler: { connectionTimeout: 5000, requestTimeout: 30000 }, maxAttempts: 2, requestChecksumCalculation: 'WHEN_REQUIRED', responseChecksumValidation: 'WHEN_REQUIRED' });
   try { await this.client.send(new HeadBucketCommand({ Bucket: this.bucket })); }
   catch (error: any) {
    if (error?.$metadata?.httpStatusCode !== 404) throw error;
    await this.client.send(new CreateBucketCommand({ Bucket: this.bucket, ...(region === 'us-east-1' ? {} : { CreateBucketConfiguration: { LocationConstraint: region as any } }) }));
   }
   if (process.env.S3_PROVIDER === 'garage') {
    // Garage usa permissões por chave/bucket e não implementa políticas S3.
    // Verificamos o canal de publicação de websites e a negação de leitura anônima.
    try {
     const website = await this.client.send(new GetBucketWebsiteCommand({ Bucket: this.bucket }));
     // Garage 2.6 retorna 204 quando não existe configuração de website.
     if (website.$metadata.httpStatusCode !== 204 || website.IndexDocument || website.ErrorDocument || website.RedirectAllRequestsTo || website.RoutingRules?.length)
      throw new Error('Publicação de website proibida para documentos privados.');
    }
    catch (error: any) { if (error?.name !== 'NoSuchWebsiteConfiguration') throw error; }
    const id = randomUUID(); const probe = `quarantine/privacy-${id}`;
    try {
     await this.client.send(new PutObjectCommand({ Bucket: this.bucket, Key: probe, Body: encryptBytes(Buffer.from('private-probe'), `privacy:${id}`) }));
     const anonymous = await fetch(`${endpoint.toString().replace(/\/$/, '')}/${this.bucket}/${probe}`, { redirect: 'manual', signal: AbortSignal.timeout(5000) });
     await anonymous.arrayBuffer();
     if (![401, 403].includes(anonymous.status)) throw new Error('Negação de acesso anônimo não confirmada.');
    } finally { await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: probe })); }
   } else {
    try {
     const policy = await this.client.send(new GetBucketPolicyCommand({ Bucket: this.bucket }));
     if (policy.Policy?.trim()) throw new Error('Bucket com política explícita requer revisão de privacidade.');
    } catch (error: any) { if (!['NoSuchBucketPolicy'].includes(error?.name)) throw error; }
   }
   const acl = await this.client.send(new GetBucketAclCommand({ Bucket: this.bucket }));
   if (acl.Grants?.some(g => g.Grantee?.URI?.endsWith('/AllUsers') || g.Grantee?.URI?.endsWith('/AuthenticatedUsers'))) throw new Error('ACL pública proibida.');
   this.ready = true;
  } catch (error) { console.error('Storage privado indisponível; uploads e downloads bloqueados.', error instanceof Error ? error.name : 'UNKNOWN'); }
 }
 onModuleDestroy() { this.client?.destroy(); }
 private connection() { if (!this.client || !this.ready) throw new ServiceUnavailableException('Armazenamento privado ainda não configurado ou indisponível.'); return this.client; }
 async put(key: string, bytes: Buffer, purpose: string) {
  await this.connection().send(new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: encryptBytes(bytes, purpose), ContentType: 'application/octet-stream' }));
 }
 async get(key: string, purpose: string, maxBytes = 20 * 1024 * 1024): Promise<Buffer> {
  const response = await this.connection().send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
  if (!response.Body) throw new Error('Arquivo indisponível.'); const chunks: Buffer[] = []; let size = 0;
  const stream = response.Body as AsyncIterable<Uint8Array> & { destroy(): void };
  for await (const chunk of stream) {
   size += chunk.length; if (size > maxBytes + 32) { stream.destroy(); throw new Error('Arquivo excede o tamanho autorizado.'); }
   chunks.push(Buffer.from(chunk));
  }
  return decryptBytes(Buffer.concat(chunks), purpose);
 }
 async remove(key: string) { await this.connection().send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key })); }
}
