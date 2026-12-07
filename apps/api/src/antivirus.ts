import { connect } from 'node:net';
import { once } from 'node:events';
export async function scanBytes(bytes: Buffer, host = process.env.CLAMD_HOST, port = Number(process.env.CLAMD_PORT || 3310)): Promise<'CLEAN' | 'INFECTED'> {
 if (!host) throw new Error('Antivírus não configurado.');
 const socket = connect({ host, port });
 const response = new Promise<string>((resolve, reject) => {
  let text = ''; socket.setTimeout(60000);
  socket.on('timeout', () => socket.destroy(new Error('Tempo de verificação excedido.')));
  socket.on('error', reject);
  socket.on('data', chunk => { text += chunk.toString(); if (text.length > 4096) socket.destroy(new Error('Resposta inválida.')); if (text.includes('\0')) resolve(text.split('\0')[0]); });
  socket.on('end', () => { if (!text.includes('\0')) reject(new Error('Verificação incompleta.')); });
 });
 // Instalar o tratamento antes da conexão evita erros de socket sem consumidor.
 response.catch(() => undefined);
 try {
  await once(socket, 'connect');
  socket.write('zINSTREAM\0');
  for (let offset = 0; offset < bytes.length; offset += 65536) {
   const chunk = bytes.subarray(offset, offset + 65536); const header = Buffer.alloc(4); header.writeUInt32BE(chunk.length);
   if (!socket.write(Buffer.concat([header, chunk]))) await once(socket, 'drain');
  }
  socket.write(Buffer.alloc(4)); const result = await response;
  if (/^stream: OK$/.test(result)) return 'CLEAN';
  if (/^stream: .+ FOUND$/.test(result)) return 'INFECTED';
  throw new Error('Antivírus não concluiu a análise.');
 } finally { socket.destroy(); }
}
