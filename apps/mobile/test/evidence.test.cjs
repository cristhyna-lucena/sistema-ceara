const test=require('node:test'),assert=require('node:assert/strict');
const {createEvidenceActions}=require('../src/features/beneficiaries/evidence');
test('evidence attachment reconciles a lost response and never repeats an already associated proof',async()=>{
 let saved=false,posts=0;const client={request:async(path,options)=>{if(options){posts++;saved=true;throw new TypeError('Network response lost');}return {links:saved?[{kind:'RESPONSIBLE',evidenceFileId:'file',status:'PENDING'}]:[]};}};
 const actions=createEvidenceActions(client);await actions.attach('person','RESPONSIBLE','file');assert.equal(posts,1);await actions.attach('person','RESPONSIBLE','file');assert.equal(posts,1);
});
test('a conflict with a different proof or a rejected link is never reported as success',async()=>{
 const error=Object.assign(Error('Changed'),{status:409});
 for(const link of [{kind:'RESPONSIBLE',evidenceFileId:'other',status:'PENDING'},{kind:'RESPONSIBLE',evidenceFileId:'file',status:'REJECTED'}])await assert.rejects(()=>createEvidenceActions({request:async(path,options)=>{if(options)throw error;return {links:[link]};}}).attach('person','RESPONSIBLE','file'),e=>e===error);
});
test('gateway allows only beneficiary proof association, never administrative verification',()=>{
 const {allowedRoute}=require('../../../scripts/mobile-demo-gateway.cjs'),id='11111111-2222-4333-8444-555555555555';assert.equal(allowedRoute('POST','/beneficiaries/'+id+'/links'),true);assert.equal(allowedRoute('POST','/beneficiaries/invalid/links'),false);assert.equal(allowedRoute('POST','/admin/links/'+id+'/verify'),false);
});
test('attaching proof never overwrites a link kind changed in another operation',async()=>{
 let posts=0;const client={request:async(path,options)=>{if(options)posts++;return {links:[{kind:'SELF',status:'PENDING'}]};}};
 await assert.rejects(()=>createEvidenceActions(client).attach('person','RESPONSIBLE','file'),e=>e.status===409);assert.equal(posts,0);
});
