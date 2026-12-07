import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32(input: Buffer): string {
 let value=0,bits=0,result=''; for(const byte of input){ value=(value<<8)|byte;bits+=8;while(bits>=5){result+=alphabet[(value>>>(bits-5))&31];bits-=5;} }
 if(bits) result+=alphabet[(value<<(5-bits))&31]; return result;
}
export function decode32(input: string): Buffer {
 let value=0,bits=0;const result:number[]=[];
 for(const char of input.toUpperCase().replace(/=+$/,'')){const index=alphabet.indexOf(char);if(index<0)throw new Error('Base32 inválida.');value=(value<<5)|index;bits+=5;if(bits>=8){result.push((value>>>(bits-8))&255);bits-=8;}}
 return Buffer.from(result);
}
export const newTotpSecret=()=>base32(randomBytes(20));
export function hotp(secret: string, counter: number, digits=6): string {
 const data=Buffer.alloc(8);data.writeBigUInt64BE(BigInt(counter));
 const digest=createHmac('sha1',decode32(secret)).update(data).digest();const offset=digest[19]&15;
 return ((digest.readUInt32BE(offset)&0x7fffffff)%10**digits).toString().padStart(digits,'0');
}
export function verifyTotp(secret: string, code: string, lastStep: number, now=Date.now()): number | null {
 if(!/^\d{6}$/.test(code))return null;
 const step=Math.floor(now/30000);
 for(const candidate of [step,step-1,step+1])if(candidate>lastStep&&timingSafeEqual(Buffer.from(hotp(secret,candidate)),Buffer.from(code)))return candidate;
 return null;
}
