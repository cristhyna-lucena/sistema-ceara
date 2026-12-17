'use client';
import {useRef,useState} from 'react';
import Link from 'next/link';
import {api,date} from '../lib/api';
import {useResource} from '../lib/resource';
import {useSession} from './session';
import {Heading,Message} from './ui';
import {LEGAL_MODELS} from '../lib/legal-models';
import {textToHtml} from '../lib/import-document';
import {RichEditor} from './rich-editor';
import {LegalContent} from './legal-content';
const plainLength=(html:string)=>html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().length;
type Legal={id:string;kind:'TERMS'|'PRIVACY';version:number;content:string;format?:string;sha256:string;publishedAt:string};
export function LegalManagement(){
 const session=useSession(),can=(code:string)=>session.grants.some(g=>g.code===code&&g.scope==='MUNICIPAL'),[kind,setKind]=useState<'TERMS'|'PRIVACY'>('TERMS'),[page,setPage]=useState(1),current=useResource<Legal[]>('/legal/current',can('legal.view')),history=useResource<Legal[]>(`/admin/legal?kind=${kind}&page=${page}&limit=10`,can('legal.view'));
 const [editing,setEditing]=useState<{kind:Legal['kind'];baseVersion:number;content:string}|null>(null),[selected,setSelected]=useState<Legal|null>(null),[preview,setPreview]=useState(false),[confirmed,setConfirmed]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),lock=useRef(false);
 if(!can('legal.view'))return <Message error>Seu perfil não permite consultar o histórico de textos legais.</Message>;
 const names={TERMS:'Termo de adesão',PRIVACY:'Política de privacidade'} as const;
 const live=current.data?.find(v=>v.kind===kind);
 const reading=selected&&selected.kind===kind?selected:null;
 const step=!editing?0:!preview?1:2;
 function start(useModel=false){setEditing({kind,baseVersion:live?.version||0,content:useModel?textToHtml(LEGAL_MODELS[kind]):!live?'':live.format==='HTML'?live.content:textToHtml(live.content)});setPreview(false);setConfirmed(false);setError('');setNotice('');setSelected(null);}
 async function publish(e:React.FormEvent){e.preventDefault();if(!editing||lock.current||!confirmed||!preview)return;lock.current=true;setBusy(true);setError('');setNotice('');try{await api('/admin/legal',{method:'POST',body:{...editing,format:'HTML'}});setEditing(null);setNotice(`${names[kind]} publicado. As versões anteriores e os aceites já feitos continuam guardados.`);current.reload();history.reload();}catch(f:any){setError(f.message);}finally{lock.current=false;setBusy(false);}}
 const outdated=editing&&current.data&&(current.data.find(v=>v.kind===editing.kind)?.version||0)!==editing.baseVersion;
 return <div className="legal-desk">
  <Heading title="Termos e privacidade">Os dois textos que a família aceita ao criar a conta. Cada publicação vale na hora; as versões anteriores e os aceites ficam guardados.</Heading>
  {[error,current.error,history.error].filter(Boolean).map((message,i)=><Message key={i} error>{message}</Message>)}{notice&&<Message>{notice}</Message>}
  <div className="doc-tabs" role="tablist" aria-label="Documento">
   {(['TERMS','PRIVACY'] as const).map(k=>{const v=current.data?.find(x=>x.kind===k);return <button key={k} role="tab" type="button" aria-selected={kind===k} disabled={busy||!!editing} onClick={()=>{setKind(k);setPage(1);setSelected(null);}}><strong>{names[k]}</strong><small className={v?'ok':'pending'}>{v?`Publicado · versão ${v.version}`:'Ainda não publicado'}</small></button>;})}
  </div>
  <div className="legal-grid">
   <section className="paper" aria-label={names[kind]}>
    {editing?<form id="legal-form" onSubmit={publish}>
     {outdated&&<Message error>Alguém publicou uma versão mais nova enquanto você escrevia. Seu texto foi mantido. <button className="link-button" type="button" disabled={busy} onClick={()=>{setEditing({...editing,baseVersion:current.data?.find(v=>v.kind===editing.kind)?.version||0});setPreview(false);setConfirmed(false);}}>Usar a versão nova como base</button></Message>}
     {preview?<LegalContent content={editing.content} format="HTML"/>:<RichEditor label={`Texto do ${names[kind].toLowerCase()}`} disabled={busy} value={editing.content} placeholder="Escreva aqui, cole do Word ou use Importar Word ou PDF." onChange={html=>{setEditing(cur=>cur&&{...cur,content:html});setPreview(false);setConfirmed(false);}}/>}
    </form>:reading?<><p className="paper-meta">Versão {reading.version}, publicada em {date(reading.publishedAt)}</p><LegalContent content={reading.content} format={reading.format}/></>
    :live?<><p className="paper-meta">Em vigor: versão {live.version}, publicada em {date(live.publishedAt)}</p><LegalContent content={live.content} format={live.format}/></>
    :<div className="paper-empty"><h2>{names[kind]} ainda não foi publicado</h2><p>Enquanto ele não for publicado, as famílias não conseguem criar conta. Comece com o modelo sugerido e ajuste o que a Prefeitura precisar.</p>{can('legal.publish')&&<div className="paper-empty-actions"><button className="button" type="button" onClick={()=>start(true)}>Começar com o modelo sugerido</button><button className="button secondary" type="button" onClick={()=>start(false)}>Escrever do zero</button></div>}</div>}
   </section>
   <aside className="legal-side">
    {editing?<div className="side-card">
     <h2>Publicar {names[kind].toLowerCase()}</h2>
     <ol className="steps">
      <li className={step>1?'done':'now'}><strong>Escrever</strong><span>Texto aprovado pela Prefeitura.</span></li>
      <li className={step===2?'now':''}><strong>Revisar</strong><span>Leia o texto como a família vai ver.</span></li>
      <li><strong>Publicar</strong><span>Vale na hora para novos cadastros.</span></li>
     </ol>
     {!preview?<button className="button" type="button" disabled={busy||plainLength(editing.content)<20} onClick={()=>setPreview(true)}>Revisar texto</button>:<>
      <label className="check"><input type="checkbox" form="legal-form" checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)}/>Li o texto inteiro e tenho autorização para publicar</label>
      <button className="button" form="legal-form" disabled={busy||!confirmed}>{busy?'Publicando…':'Publicar agora'}</button>
      <button className="button secondary" type="button" disabled={busy} onClick={()=>{setPreview(false);setConfirmed(false);}}>Voltar a editar</button></>}
     <button className="link-button" type="button" disabled={busy} onClick={()=>setEditing(null)}>Cancelar e descartar</button>
    </div>:<div className="side-card">
     <h2>{live?'Em vigor':'Situação'}</h2>
     <p>{live?`Versão ${live.version}, desde ${date(live.publishedAt)}.`:'Nenhuma versão publicada.'}</p>
     {can('legal.publish')&&live&&<button className="button" type="button" disabled={busy} onClick={()=>start(false)}>Escrever nova versão</button>}
     {live&&<Link className="side-link" href={kind==='TERMS'?'/termos':'/privacidade'} target="_blank" rel="noopener">Ver como a família vê ↗</Link>}
    </div>}
    <div className="side-card">
     <h2>Histórico</h2>
     {!history.data?<p className="muted">Carregando…</p>:history.data.length===0?<p className="muted">Nenhuma versão ainda.</p>:<ul className="versions">{history.data.map(row=><li key={row.id}><button type="button" aria-pressed={reading?.id===row.id} disabled={busy||!!editing} onClick={()=>setSelected(reading?.id===row.id?null:row)}><strong>Versão {row.version}{row.id===live?.id?' · em vigor':''}</strong><small>{date(row.publishedAt)}</small></button></li>)}</ul>}
     {(page>1||(history.data?.length||0)>=10)&&<div className="form-actions"><button className="button secondary small" disabled={busy||page===1} onClick={()=>setPage(page-1)}>Anteriores</button><button className="button secondary small" disabled={busy||!history.data||history.data.length<10} onClick={()=>setPage(page+1)}>Mais antigas</button></div>}
    </div>
   </aside>
  </div>
 </div>;
}
