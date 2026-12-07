import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { encrypt,decrypt,lookup,encryptBytes,decryptBytes } from '../src/crypto';
import { base32,hotp,verifyTotp } from '../src/totp';
process.env.DATA_ENCRYPTION_KEY=randomBytes(32).toString('hex');
process.env.LOOKUP_HMAC_KEY=randomBytes(32).toString('hex');
test('criptografia autenticada vincula dado à finalidade e detecta corrupção',()=>{
 const a=encrypt('dado sensível','beneficiary:1');const b=encrypt('dado sensível','beneficiary:1');
 assert.notEqual(a,b);assert.equal(decrypt(a,'beneficiary:1'),'dado sensível');
 assert.throws(()=>decrypt(a,'beneficiary:2'));
 const pieces=a.split('.');const bytes=Buffer.from(pieces[3],'base64url');bytes[0]^=1;pieces[3]=bytes.toString('base64url');assert.throws(()=>decrypt(pieces.join('.'),'beneficiary:1'));
 assert.equal(lookup('123','cpf'),lookup('123','cpf'));assert.notEqual(lookup('123','cpf'),lookup('123','email'));
});
test('arquivo cifrado preserva bytes e rejeita troca de identidade ou corrupção', () => {
 const raw = Buffer.from([0, 1, 255, 128, 32, 50]); const encrypted = encryptBytes(raw, 'file:synthetic');
 assert.notDeepEqual(encrypted, raw); assert.deepEqual(decryptBytes(encrypted, 'file:synthetic'), raw);
 assert.throws(() => decryptBytes(encrypted, 'file:other'));
 encrypted[encrypted.length - 1] ^= 1; assert.throws(() => decryptBytes(encrypted, 'file:synthetic'));
});
test('HOTP atende vetores RFC 4226 e TOTP recusa reutilização',()=>{
 const secret=base32(Buffer.from('12345678901234567890'));
 const expected=['755224','287082','359152','969429','338314','254676','287922','162583','399871','520489'];
 expected.forEach((value,index)=>assert.equal(hotp(secret,index),value));
 const now=1800000;const step=Math.floor(now/30000);const code=hotp(secret,step);
 assert.equal(verifyTotp(secret,code,-1,now),step);assert.equal(verifyTotp(secret,code,step,now),null);
 assert.equal(verifyTotp(secret,'bad',-1,now),null);
});
