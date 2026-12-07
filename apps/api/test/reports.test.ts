import { test } from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { reportPeriod } from '../src/reports';
import { reportWorkbook, spreadsheetText } from '../src/report-workbook';
import { applicationWhere } from '../src/applications';
import { beneficiaryWhere } from '../src/beneficiaries';
test('concessão municipal mantém alcance completo quando coexistem concessões atribuídas',()=>{
 const actor={id:'operator',grants:[{code:'reports.view',scope:'MUNICIPAL'},{code:'reports.view',scope:'ASSIGNED'}]} as any;
 assert.deepEqual(applicationWhere(actor,'reports.view'),{});
 assert.deepEqual(beneficiaryWhere(actor,'reports.view'),{archivedAt:null});
});
test('período de relatório considera dias municipais completos e rejeita datas impossíveis',()=>{
 const p=reportPeriod('2026-12-01','2026-12-01');assert.equal(p.gte?.toISOString(),'2026-12-01T03:00:00.000Z');assert.equal(p.lt?.toISOString(),'2026-12-02T03:00:00.000Z');
 assert.throws(()=>reportPeriod('2026-02-30'));assert.throws(()=>reportPeriod('2026-12-02','2026-12-01'));
});
test('Excel preserva texto e zeros, contém filtro e não executa conteúdo como fórmula ou link',async()=>{
 const inputs=['00123456789','=HYPERLINK("https://example.test")','  @SUM(A1:A2)','+1','-1','<tag>& teste','https://example.test'];
 const bytes=await reportWorkbook({columns:['Texto'],rows:inputs.map(v=>[v])},{kind:'Teste',generatedAt:new Date().toISOString(),filters:'{}',total:inputs.length,purpose:'Verificação sintética'});
 const book=new ExcelJS.Workbook();await book.xlsx.load(bytes as any);const sheet=book.getWorksheet('Relatório')!;
 assert.ok(sheet.autoFilter);assert.equal(sheet.views[0].state,'frozen');
 inputs.forEach((value,i)=>{const cell=sheet.getCell(i+2,1);assert.equal(cell.type,ExcelJS.ValueType.String);assert.equal(cell.value,spreadsheetText(value));});
 assert.equal(book.worksheets.length,2);
});
