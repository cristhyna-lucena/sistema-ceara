const assert=require('node:assert/strict');
module.exports=async({page,origin,db})=>{
 await page.goto(origin+'/admin/usuarios',{waitUntil:'networkidle',timeout:90000});await page.getByRole('heading',{name:'Usuários',exact:true}).waitFor();
 await page.getByRole('row').filter({hasText:'Conta revisada de ensaio'}).getByRole('button',{name:'Consultar conta',exact:true}).click();
 await page.getByLabel('Nome da conta',{exact:true}).fill('Conta final de ensaio visual');await page.getByRole('button',{name:'Salvar nome da conta',exact:true}).click();await page.getByText('Conta atualizada. As sessões afetadas foram encerradas.',{exact:true}).waitFor();
 const target=await db.user.findFirstOrThrow({where:{name:'Conta final de ensaio visual'}});assert.ok(target);
 await page.getByLabel('Perfil simples de ensaio',{exact:true}).check();await page.getByLabel('Conferi os perfis selecionados e autorizo substituir as atribuições atuais e encerrar as sessões desta conta',{exact:true}).check();await page.getByRole('button',{name:'Salvar perfis da conta',exact:true}).click();
 await page.getByText('Conta atualizada. As sessões afetadas foram encerradas.',{exact:true}).waitFor();await require('./accessibility-check.cjs')(page,'manutencao-usuarios');await page.screenshot({path:'output/web/manutencao-usuarios-desktop.png',fullPage:true});
 await page.goto(origin+'/admin/perfis',{waitUntil:'networkidle'});await page.getByLabel('Perfil',{exact:true}).selectOption({label:'Perfil simples de ensaio'});
 const permission=page.locator('.permission-row').filter({hasText:'Perfis'}).filter({hasText:'Listar'});await permission.getByLabel('Municipais autorizados').check();await page.getByRole('button',{name:/Revisar alterações/}).click();await page.getByRole('dialog').waitFor();
 await require('./accessibility-check.cjs')(page,'confirmacao-permissoes');await page.getByRole('button',{name:'Voltar',exact:true}).click();
};
