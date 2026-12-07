import ExcelJS from 'exceljs';
export type ReportTable = { columns:string[]; rows:(string|number|null)[][] };
// Strings are always written as text, never as Excel formula objects or links.
export function spreadsheetText(value:string){
 const clean=value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
 return /^[\s\uFEFF]*[=+@-]/u.test(clean)?"'"+clean:clean;
}
export async function reportWorkbook(table:ReportTable,meta:{kind:string;generatedAt:string;filters:string;total:number;purpose:string}){
 const workbook=new ExcelJS.Workbook();workbook.creator='CIPTEA Ibiapina';
 const sheet=workbook.addWorksheet('Relatório',{views:[{state:'frozen',ySplit:1}]});
 sheet.columns=table.columns.map(header=>({header,width:Math.min(46,Math.max(22,header.length+3))}));
 for(const values of table.rows)sheet.addRow(values.map(value=>typeof value==='string'?spreadsheetText(value):value));
 sheet.autoFilter={from:{row:1,column:1},to:{row:Math.max(1,sheet.rowCount),column:table.columns.length}};
 sheet.eachRow((row,index)=>{row.font={name:'Arial',size:10};row.alignment={vertical:'top',wrapText:true};if(index===1){row.font={name:'Arial',size:10,bold:true,color:{argb:'FFFFFFFF'}};row.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF176849'}};row.height=28;}});
 const info=workbook.addWorksheet('Informações');info.columns=[{width:25},{width:90}];
 for(const row of [['Relatório',meta.kind],['Gerado em',meta.generatedAt],['Fuso horário','America/Fortaleza'],['Filtros',meta.filters],['Total de registros',meta.total],['Finalidade',meta.purpose],['Observação','Exportação operacional. Não substitui a entrega integral de dados e anexos.']])info.addRow(row.map(v=>typeof v==='string'?spreadsheetText(v):v));
 info.eachRow(row=>{row.font={name:'Arial',size:10};row.alignment={wrapText:true,vertical:'top'};});
 return Buffer.from(await workbook.xlsx.writeBuffer());
}
