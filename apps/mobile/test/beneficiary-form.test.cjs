const test=require('node:test'),assert=require('node:assert/strict');
const {blankForm,beneficiaryInput}=require('../src/features/beneficiaries/form');
const valid=()=>({...blankForm(),fullName:'Pessoa ficticia',birthDate:'29/02/2024'});
test('cadastro transforma data e endereco sem inventar CPF ou comprovante',()=>{
 const {body,errors}=beneficiaryInput({...valid(),fullName:' Pessoa ficticia ',state:'ce',postalCode:'62360-000',cpf:'123.456.789-01',city:' Ibiapina '},'2026-12-06');
 assert.deepEqual(errors,{});assert.equal(body.birthDate,'2024-02-29');assert.equal(body.fullName,'Pessoa ficticia');assert.equal(body.cpf,'12345678901');assert.deepEqual(body.address,{city:'Ibiapina',state:'CE',postalCode:'62360000'});assert.equal(body.evidenceFileId,undefined);
 const minimal=beneficiaryInput(valid(),'2026-12-06').body;assert.equal(minimal.cpf,undefined);assert.equal(minimal.address,undefined);assert.equal(minimal.kind,'RESPONSIBLE');
});
test('data impossivel, futura ou incompleta e nomes vazios sao recusados',()=>{
 for(const date of ['29/02/2025','31/04/2020','01/01/2027','12/12/','2020-01-01','00/00/0000'])assert.ok(beneficiaryInput({...valid(),birthDate:date},'2026-12-06').errors.birthDate,date);
 assert.ok(beneficiaryInput({...valid(),fullName:'  '}).errors.fullName);
 assert.ok(beneficiaryInput({...valid(),cpf:'123'}).errors.cpf);
 assert.ok(beneficiaryInput({...valid(),state:'CEARA',postalCode:'123'}).errors.state);
 assert.ok(beneficiaryInput({...valid(),kind:'ADMIN'}).errors.kind);
});
test('gateway permite cadastro e edicao UUID; alteracoes administrativas continuam bloqueadas',()=>{
 const {allowedRoute}=require('../../../scripts/mobile-demo-gateway.cjs');
 for(const [method,path]of[['GET','/beneficiaries'],['POST','/beneficiaries'],['GET','/beneficiaries/12345678-1234-4234-8234-123456789012'],['PATCH','/beneficiaries/12345678-1234-4234-8234-123456789012']])assert.equal(allowedRoute(method,path),true);
 for(const [method,path]of[['GET','/admin/users'],['PATCH','/beneficiaries/invalid'],['POST','/admin/links/abc/verify'],['GET','/beneficiaries/../admin'],['DELETE','/beneficiaries/12345678-1234-4234-8234-123456789012']])assert.equal(allowedRoute(method,path),false);
});
test('edicao envia somente alteracoes e permite limpar contato/endereco sem mudar vinculo',()=>{
 const {editForm,beneficiaryEditInput}=require('../src/features/beneficiaries/form');
 const person={id:'test',version:7,fullName:'Pessoa ficticia',birthDate:'2014-03-15',phone:'85999999999',socialName:'Nome social',address:{city:'Ibiapina',state:'CE'}};
 const initial=editForm(person);assert.equal(initial.birthDate,'15/03/2014');assert.equal(beneficiaryEditInput(initial,person).changed,false);
 const change=beneficiaryEditInput({...initial,phone:'',socialName:'',city:'',state:''},person);assert.deepEqual(change.errors,{});assert.deepEqual(change.body,{version:7,socialName:'',phone:'',address:{}});assert.equal(change.body.kind,undefined);
 const cpfPerson={...person,cpf:'12345678901'};assert.ok(beneficiaryEditInput({...editForm(cpfPerson),cpf:''},cpfPerson).errors.cpf);
 assert.ok(beneficiaryEditInput({...initial,birthDate:'31/02/2014'},person).errors.birthDate);
});
