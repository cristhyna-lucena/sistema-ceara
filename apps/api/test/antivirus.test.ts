import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { scanBytes } from '../src/antivirus';
import { detectDocument } from '../src/files';

test('formatos falsos e arquivos sem assinatura completa são recusados', () => {
 assert.equal(detectDocument(Buffer.from('<script>alert(1)</script>')), null);
 assert.equal(detectDocument(Buffer.from('%PDF-1.7 truncated')), null);
 assert.equal(detectDocument(Buffer.from('%PDF-1.7\n synthetic\n%%EOF')), 'application/pdf');
});
test('protocolo clamd envia bytes em blocos e só aceita conclusão explícita', async () => {
 // Servidor de protocolo exclusivo deste teste. Não simula o motor antivírus em produção.
 for (const expected of ['CLEAN', 'INFECTED', 'ERROR'] as const) {
  const raw = Buffer.alloc(130000, 97); let received = Buffer.alloc(0);
  const server = createServer(socket => {
   let pending = Buffer.alloc(0); let command = false;
   socket.on('data', chunk => {
    pending = Buffer.concat([pending, chunk]);
    if (!command) { if (pending.length < 10) return; assert.equal(pending.subarray(0, 10).toString(), 'zINSTREAM\0'); pending = pending.subarray(10); command = true; }
    while (pending.length >= 4) {
     const size = pending.readUInt32BE(); if (pending.length < size + 4) break;
     const content = pending.subarray(4, 4 + size); pending = pending.subarray(4 + size); received = Buffer.concat([received, content]);
     if (size === 0) {
      const reply = expected === 'CLEAN' ? 'stream: OK\0' : expected === 'INFECTED' ? 'stream: Test-Signature FOUND\0' : 'stream: scanner unavailable ERROR\0';
      socket.write(reply.slice(0, 4)); socket.end(reply.slice(4)); break;
     }
    }
   });
  });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  try {
   const address = server.address() as { port: number };
   if (expected === 'ERROR') await assert.rejects(() => scanBytes(raw, '127.0.0.1', address.port));
   else assert.equal(await scanBytes(raw, '127.0.0.1', address.port), expected);
   assert.deepEqual(received, raw);
  } finally { await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
 }
 await assert.rejects(() => scanBytes(Buffer.from('x'), ''));
});
