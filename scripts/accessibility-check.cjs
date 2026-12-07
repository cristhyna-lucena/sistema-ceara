const {default:AxeBuilder}=require('@axe-core/playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async(page,name)=>{
 const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
 fs.mkdirSync('output/acessibilidade',{recursive:true});fs.writeFileSync('output/acessibilidade/'+name+'.json',JSON.stringify({url:page.url().split('#')[0],violations:result.violations,incomplete:result.incomplete,passedRules:result.passes.map(r=>r.id)},null,2));
 assert.deepEqual(result.violations.map(r=>({id:r.id,impact:r.impact,nodes:r.nodes.map(n=>n.target)})),[],name+': corrigir violacoes automaticas de acessibilidade');
};
