const test=require('node:test'),assert=require('node:assert/strict');
const {cardState,municipalDay,canExport,validateArtifact}=require('../src/features/cards/model');
test('gateway limits lifecycle operations to known card IDs and keeps policy administration private',()=>{
 const {allowedRoute}=require('../../../scripts/mobile-demo-gateway.cjs'),id='11111111-2222-4333-8444-555555555555';
 assert.equal(allowedRoute('GET','/cards/'+id+'/lifecycle-options'),true);for(const kind of ['renew','reissue'])assert.equal(allowedRoute('POST','/cards/'+id+'/'+kind),true);
 assert.equal(allowedRoute('POST','/cards/invalid/renew'),false);assert.equal(allowedRoute('PATCH','/admin/cards/lifecycle-policy'),false);assert.equal(allowedRoute('POST','/cards/'+id+'/revoke'),false);
});
test('validity follows Fortaleza civil day and never exports unavailable cards',()=>{
 assert.equal(municipalDay(new Date('2026-12-07T02:59:00Z')),'2026-12-06');
 assert.equal(cardState({status:'ACTIVE',validUntil:'2026-12-06T00:00:00Z'},'2026-12-06'),'ACTIVE');
 assert.equal(cardState({status:'ACTIVE',validUntil:'2026-12-06T00:00:00Z'},'2026-12-07'),'EXPIRED');
 assert.equal(cardState({status:'ACTIVE',validUntil:null}),'UNAVAILABLE');assert.equal(cardState({status:'REVOKED'}),'REVOKED');
});
test('export requires both download and sharing OWN permissions',()=>{
 const grants=[{code:'cards.share',scope:'OWN'},{code:'cards.download_pdf',scope:'OWN'}];assert.equal(canExport(grants,'pdf'),true);assert.equal(canExport(grants,'image'),false);assert.equal(canExport(grants.slice(1),'pdf'),false);assert.equal(canExport(grants.map(g=>({...g,scope:'MUNICIPAL'})),'pdf'),false);
});
test('artifact validation rejects wrong MIME, truncated and swapped formats',()=>{
 const bytes=new TextEncoder().encode('%PDF-1.7 test\n%%EOF');assert.equal(validateArtifact({bytes,mime:'application/pdf'},'pdf').bytes,bytes);assert.throws(()=>validateArtifact({bytes,mime:'image/png'},'pdf'));assert.throws(()=>validateArtifact({bytes:bytes.slice(0,12),mime:'application/pdf'},'pdf'));assert.throws(()=>validateArtifact({bytes,mime:'image/png'},'image'));
});
