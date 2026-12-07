import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateLayout, verificationUrl } from '../src/card-renderer';
import { municipalDate } from '../src/dates';
const sample = () => ({ format:'CIPTEA_V1',width:1012,height:638,printWidthMm:85.6,title:'AMOSTRA',issuer:'TESTE SINTETICO',background:'#ffffff',foreground:'#123456',photo:{x:30,y:130,width:180,height:230},qr:{x:760,y:380,width:220,height:220},fields:[{field:'fullName',label:'Nome',x:250,y:160,width:700,fontSize:30}],publicFields:[] });
test('modelo recusa sobreposição que prejudicaria leitura de foto ou QR', () => {
 assert.equal(validateLayout(sample()).format,'CIPTEA_V1');
 const overlap=sample();overlap.qr={...overlap.photo,width:220,height:220};assert.throws(()=>validateLayout(overlap));
 const text=sample();text.fields[0].y=420;assert.throws(()=>validateLayout(text));
 const header=sample();header.title='X'.repeat(90);assert.throws(()=>validateLayout(header));
});
test('modelo público não aceita CPF ou dados clínicos', () => {
 assert.throws(()=>validateLayout({...sample(),publicFields:['cpf']}));
 assert.throws(()=>validateLayout({...sample(),fields:[{...sample().fields[0],field:'diagnosis'}]}));
});
test('URL do QR exige HTTPS e mantém token fora de caminho e consulta', () => {
 const raw='A'.repeat(43),result=new URL(verificationUrl('https://portal.example.test',raw));
 assert.equal(result.pathname,'/verificar');assert.equal(result.search,'');assert.equal(result.hash,'#'+raw);
 for(const origin of ['http://portal.example.test','https://user:pass@portal.example.test','https://portal.example.test/caminho','https://portal.example.test?tracking=1']) assert.throws(()=>verificationUrl(origin,raw));
});
test('validade usa o dia civil municipal, inclusive na virada UTC', () => {
 assert.equal(municipalDate(new Date('2026-12-02T01:00:00Z')),'2026-12-01');
 assert.equal(municipalDate(new Date('2026-12-02T03:00:00Z')),'2026-12-02');
});
