const fields=['fullName','birthDate','socialName','cpf','phone','street','number','district','city','state','postalCode','complement'];
const blankForm=()=>Object.fromEntries([...fields.map(field=>[field,'']),['kind','RESPONSIBLE']]);
function beneficiaryInput(form, today=new Date().toISOString().slice(0,10)) {
 const errors={};
 const fullName=String(form.fullName||'').trim();
 if(fullName.length<2||fullName.length>160)errors.fullName='Informe o nome completo, com 2 a 160 caracteres.';
 const match=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(form.birthDate||'');
 const birthDate=match?`${match[3]}-${match[2]}-${match[1]}`:'';
 const date=new Date(birthDate+'T00:00:00Z');
 if(!match||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==birthDate||birthDate>today||match[3]==='0000')errors.birthDate='Informe uma data válida, sem ser futura, no formato dia/mês/ano.';
 if(!['SELF','RESPONSIBLE'].includes(form.kind))errors.kind='Escolha para quem é o cadastro.';
 const cpf=String(form.cpf||'').replace(/[.\-\s]/g,'');
 if(cpf&&!/^\d{11}$/.test(cpf))errors.cpf='Informe os 11 números do CPF ou deixe o campo vazio.';
 const state=String(form.state||'').trim().toUpperCase(),postalCode=String(form.postalCode||'').replace(/[-\s]/g,'');
 if(state&&!/^[A-Z]{2}$/.test(state))errors.state='Informe a UF com duas letras.';
 if(postalCode&&!/^\d{8}$/.test(postalCode))errors.postalCode='Informe os 8 números do CEP.';
 const limits={socialName:160,phone:30,street:160,number:30,district:100,city:100,complement:160};
 for(const [field,max] of Object.entries(limits))if(String(form[field]||'').trim().length>max)errors[field]=`Use no máximo ${max} caracteres.`;
 const body={fullName,birthDate,kind:form.kind};
 for(const key of ['socialName','phone'])if(String(form[key]||'').trim())body[key]=form[key].trim();
 if(cpf)body.cpf=cpf;
 const address={};for(const key of ['street','number','district','city','complement'])if(String(form[key]||'').trim())address[key]=form[key].trim();
 if(state)address.state=state;if(postalCode)address.postalCode=postalCode;
 if(Object.keys(address).length)body.address=address;
 return {body,errors};
}
const linkLabels={PENDING:'Aguardando conferência',VERIFIED:'Vínculo verificado',REJECTED:'Vínculo não aprovado',REVOKED:'Vínculo revogado'};
function editForm(person){const form=blankForm();for(const key of ['fullName','socialName','cpf','phone'])form[key]=person[key]||'';form.birthDate=(person.birthDate||'').split('-').reverse().join('/');for(const key of ['street','number','district','city','state','postalCode','complement'])form[key]=person.address?.[key]||'';return form;}
function beneficiaryEditInput(form,person,today){
 const checked=beneficiaryInput(form,today),body={version:person.version};
 for(const key of ['fullName','birthDate','socialName','phone','cpf']){
  const value=checked.body[key]||'',previous=person[key]||'';
  if(value!==previous){if(key==='cpf'&&!value)checked.errors.cpf='Para retirar um CPF já informado, procure a equipe de atendimento.';else body[key]=value;}
 }
 const keys=['street','number','district','city','state','postalCode','complement'];
 if(keys.some(key=>(checked.body.address?.[key]||'')!==(person.address?.[key]||'')))body.address=checked.body.address||{};
 return {body,errors:checked.errors,changed:Object.keys(body).length>1};
}
module.exports={blankForm,beneficiaryInput,linkLabels,editForm,beneficiaryEditInput};
