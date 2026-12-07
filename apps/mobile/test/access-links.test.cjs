const test=require('node:test'),assert=require('node:assert/strict');
const {parseAccessLink,rememberLink,getLink}=require('../src/features/access-links');
const token='a'.repeat(43),options={webUrl:'https://familias.example.org'};
test('links accept only known actions, trusted web origin and fragment credentials',()=>{
 for(const [path,mode]of[['aceitar-convite-familia','invite'],['redefinir-senha','reset'],['confirmar-email','verify']]){
  for(const url of ['ciptea-ibiapina://'+path,'ciptea-ibiapina:///'+path,'https://familias.example.org/'+path,'/'+path])assert.deepEqual(parseAccessLink(url+'#token='+token,options),{mode,token});
 }
 for(const url of ['https://evil.example.org/redefinir-senha#token='+token,'https://familias.example.org/redefinir-senha?token='+token,'https://user:pass@familias.example.org/redefinir-senha#token='+token,'ciptea-ibiapina://aceitar-convite#token='+token,'ciptea-ibiapina://redefinir-senha#token=short','ciptea-ibiapina://redefinir-senha#token='+token+'&token='+token,'javascript:alert(1)','//evil.example.org/redefinir-senha#token='+token])assert.equal(parseAccessLink(url,options),null,url);
 assert.equal(parseAccessLink('http://localhost:3300/redefinir-senha#token='+token,{webUrl:'http://localhost:3300'}),null);
 assert.equal(parseAccessLink('http://localhost:3300/redefinir-senha#token='+token,{webUrl:'http://localhost:3300',development:true}).mode,'reset');
 rememberLink({mode:'reset',token});assert.equal(getLink().token,token);rememberLink(null);assert.equal(getLink(),null);
});
