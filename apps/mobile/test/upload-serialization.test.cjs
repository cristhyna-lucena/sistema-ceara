// Use the installed Expo serializers: Node's FormData alone missed the physical iPhone failure.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require(require.resolve('typescript',{paths:[path.resolve(__dirname,'..')]}));
function load(filename,globals={}){const module={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{module,exports:module.exports,Blob,Uint8Array,TextEncoder,...globals,require:id=>{assert.equal(id,'../../utils/blobUtils');return{blobToArrayBufferAsync:blob=>blob.arrayBuffer()};}},{filename});return module.exports;}
const expo=path.dirname(require.resolve('expo/package.json'));
class NativeFormData{constructor(){this._parts=[];}}
load(path.join(expo,'src/winter/FormData.ts')).installFormDataPatch(NativeFormData);
const {createDocumentForm}=load(path.join(__dirname,'../src/features/applications/upload-form.js'),{FormData:NativeFormData});
const {convertFormDataAsync}=load(path.join(expo,'src/winter/fetch/convertFormData.ts'));
test('Expo real serializa File nativo com nome acentuado, MIME e bytes preservados',async()=>{
 const bytes=new Uint8Array([137,80,78,71,13,10,26,10,0,255]);
 const file={exists:true,size:bytes.length,name:'Bebê dormindo.png',type:'image/png',bytes:async()=>bytes};
 const form=createDocumentForm(file,'documento-sintetico');assert.equal(form.get('file'),file);
 const result=await convertFormDataAsync(form,'BOUNDARY-SYNTHETIC');const text=new TextDecoder().decode(result.body);
 assert.ok(text.includes('name="documentTypeId"'));assert.ok(text.includes('documento-sintetico'));
 assert.ok(text.includes('filename="Beb%C3%AA%20dormindo.png"'));assert.ok(text.includes('content-type: image/png'));
 assert.ok(Buffer.from(result.body).includes(Buffer.from(bytes)));
});
test('Expo real reproduz rejeicao do descritor URI legado antes do envio',async()=>{
 const form=new NativeFormData();form.append('file',{uri:'file:///teste.png',name:'teste.png',type:'image/png'});
 await assert.rejects(convertFormDataAsync(form),/Unsupported FormDataPart/);
});
test('arquivo ausente ou vazio e recusado antes de montar upload',()=>{
 for(const file of [null,{exists:false,size:12},{exists:true,size:0},{exists:true,size:NaN}])assert.throws(()=>createDocumentForm(file,'tipo'),/não está mais disponível/);
 assert.throws(()=>createDocumentForm({exists:true,size:12},'tipo'),/Selecione novamente/);
});
