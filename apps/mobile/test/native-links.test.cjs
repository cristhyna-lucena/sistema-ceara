const test=require('node:test'),assert=require('node:assert/strict'),{nativeLinks,paths}=require('../src/release/native-links');
const env={NATIVE_LINKS_ENABLED:'true',EXPO_PUBLIC_WEB_URL:'https://ciptea.municipio.gov.br',IOS_TEAM_ID:'AB12CD34EF',IOS_BUNDLE_IDENTIFIER:'br.municipio.ciptea',ANDROID_PACKAGE:'br.municipio.ciptea',ANDROID_APP_SHA256:Array(32).fill('AB').join(':')};
test('native associations are opt-in and contain only the three family access paths',()=>{
 assert.equal(nativeLinks({}),null);const result=nativeLinks(env);assert.deepEqual(result.associatedDomains,['applinks:ciptea.municipio.gov.br']);assert.deepEqual(result.apple.applinks.details[0].paths,paths);assert.deepEqual(result.intentFilters[0].data.map(d=>d.path),paths);assert.ok(!JSON.stringify(result).includes('/admin'));assert.equal(result.android[0].target.package_name,env.ANDROID_PACKAGE);
});
test('native associations reject missing identities, insecure origins and invalid certificate hashes',()=>{
 for(const value of ['http://ciptea.municipio.gov.br','https://127.0.0.1','https://site.local','https://user:password@site.gov.br','https://site.gov.br/path','https://site.gov.br?token=secret','https://site.gov.br#token=secret','https://site.gov.br:444'])assert.throws(()=>nativeLinks({...env,EXPO_PUBLIC_WEB_URL:value}));
 for(const key of ['IOS_TEAM_ID','IOS_BUNDLE_IDENTIFIER','ANDROID_PACKAGE','ANDROID_APP_SHA256'])assert.throws(()=>nativeLinks({...env,[key]:''}));assert.throws(()=>nativeLinks({...env,ANDROID_PACKAGE:'br.municipio.ciptea.dev'}));
});
test('certificate rotation is explicit and does not put tokens or private signing material in the association',()=>{
 const next=Array(32).fill('CD').join(':'),r=nativeLinks({...env,ANDROID_APP_SHA256:env.ANDROID_APP_SHA256+','+next});assert.equal(r.android[0].target.sha256_cert_fingerprints.length,2);assert.equal(JSON.stringify(r).includes('password'),false);
});
