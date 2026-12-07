const test=require('node:test'),assert=require('node:assert/strict');
const {releaseChecks}=require('../../../scripts/mobile-release-check.cjs');
const eas={build:{production:{android:{buildType:'app-bundle'}}}};
test('release check refuses missing configuration, local URLs and test identifiers',()=>{
 assert.equal(releaseChecks({},eas).filter(([,ok])=>ok).length,1);
 const env={EXPO_PUBLIC_API_URL:'https://servico.example.org/api/v1',ANDROID_PACKAGE:'br.municipio.ciptea',IOS_BUNDLE_IDENTIFIER:'br.municipio.ciptea',EXPO_PROJECT_ID:'11111111-2222-4333-8444-555555555555'};
 assert.ok(releaseChecks(env,eas).every(([,ok])=>ok));
 for(const url of ['http://api.example.org','https://localhost/api','https://user:password@api.example.org','https://api.example.org?token=secret'])assert.equal(releaseChecks({...env,EXPO_PUBLIC_API_URL:url},eas)[0][1],false);
 assert.equal(releaseChecks({...env,ANDROID_PACKAGE:'br.ibiapina.ciptea.dev'},eas)[1][1],false);
 assert.equal(releaseChecks(env,{build:{production:{android:{buildType:'apk'}}}})[4][1],false);
});
