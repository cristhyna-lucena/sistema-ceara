const paths=['/aceitar-convite-familia','/redefinir-senha','/confirmar-email'];
function nativeLinks(env={}){
 if(env.NATIVE_LINKS_ENABLED!=='true')return null;
 let url;try{url=new URL(env.EXPO_PUBLIC_WEB_URL);}catch{throw Error('Links nativos requerem origem Web HTTPS oficial.');}
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.port||url.pathname!=='/'||!url.hostname.includes('.')||/^[\d.]+$/.test(url.hostname)||/(^|\.)(localhost|local|test|invalid|example)$/.test(url.hostname))throw Error('Origem Web inválida para links nativos.');
 const identifier=value=>typeof value==='string'&&/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*){2,}$/i.test(value)&&!/(^|\.)(dev|test|example)(\.|$)/i.test(value);
 if(!identifier(env.IOS_BUNDLE_IDENTIFIER)||!identifier(env.ANDROID_PACKAGE)||!/^[A-Z0-9]{10}$/.test(env.IOS_TEAM_ID||''))throw Error('Informe Team ID e identificadores oficiais para os links nativos.');
 const fingerprints=[...new Set(String(env.ANDROID_APP_SHA256||'').split(',').map(v=>v.trim().toUpperCase()).filter(Boolean))];
 if(!fingerprints.length||fingerprints.some(v=>!/^(?:[A-F0-9]{2}:){31}[A-F0-9]{2}$/.test(v)))throw Error('Informe a impressão SHA-256 do certificado de assinatura Android.');
 return {host:url.hostname,associatedDomains:['applinks:'+url.hostname],intentFilters:[{action:'VIEW',autoVerify:true,category:['BROWSABLE','DEFAULT'],data:paths.map(path=>({scheme:'https',host:url.hostname,path:path}))}],apple:{applinks:{apps:[],details:[{appID:env.IOS_TEAM_ID+'.'+env.IOS_BUNDLE_IDENTIFIER,paths:[...paths]}]}},android:[{relation:['delegate_permission/common.handle_all_urls'],target:{namespace:'android_app',package_name:env.ANDROID_PACKAGE,sha256_cert_fingerprints:fingerprints}}]};
}
module.exports={nativeLinks,paths};
