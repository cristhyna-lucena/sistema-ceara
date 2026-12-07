import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
function key(name: string): Buffer {
 const value=process.env[name]; if(!value || !/^[a-f0-9]{64}$/i.test(value)) throw new Error(`${name}: chave de 32 bytes obrigatória.`);
 return Buffer.from(value,'hex');
}
export function encrypt(value: string, purpose: string): string {
 const iv=randomBytes(12); const cipher=createCipheriv('aes-256-gcm',key('DATA_ENCRYPTION_KEY'),iv);
 cipher.setAAD(Buffer.from(purpose)); const ciphertext=Buffer.concat([cipher.update(value,'utf8'),cipher.final()]);
 return ['v1',iv.toString('base64url'),cipher.getAuthTag().toString('base64url'),ciphertext.toString('base64url')].join('.');
}
export function decrypt(value: string, purpose: string): string {
 const [version,iv,tag,ciphertext,...rest]=value.split('.');
 if(version!=='v1'||!iv||!tag||ciphertext===undefined||rest.length) throw new Error('Envelope inválido.');
 const cipher=createDecipheriv('aes-256-gcm',key('DATA_ENCRYPTION_KEY'),Buffer.from(iv,'base64url'));
 cipher.setAAD(Buffer.from(purpose)); cipher.setAuthTag(Buffer.from(tag,'base64url'));
 return Buffer.concat([cipher.update(Buffer.from(ciphertext,'base64url')),cipher.final()]).toString('utf8');
}
export function lookup(value: string, purpose: string): string {
 return createHmac('sha256',key('LOOKUP_HMAC_KEY')).update(purpose).update('\0').update(value).digest('hex');
}
export function encryptBytes(value: Buffer, purpose: string): Buffer {
 const iv = randomBytes(12); const cipher = createCipheriv('aes-256-gcm', key('DATA_ENCRYPTION_KEY'), iv);
 cipher.setAAD(Buffer.from(purpose)); const encrypted = Buffer.concat([cipher.update(value), cipher.final()]);
 return Buffer.concat([Buffer.from('CIP1'), iv, cipher.getAuthTag(), encrypted]);
}
export function decryptBytes(value: Buffer, purpose: string): Buffer {
 if (value.length < 32 || value.subarray(0, 4).toString() !== 'CIP1') throw new Error('Envelope de arquivo inválido.');
 const cipher = createDecipheriv('aes-256-gcm', key('DATA_ENCRYPTION_KEY'), value.subarray(4, 16));
 cipher.setAAD(Buffer.from(purpose)); cipher.setAuthTag(value.subarray(16, 32));
 return Buffer.concat([cipher.update(value.subarray(32)), cipher.final()]);
}
