'use client';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { api, date } from '../lib/api';
import { useResource } from '../lib/resource';
import { useSession } from './session';
import { Footer, Heading, Message, PublicHeader } from './ui';
import { PasswordInput } from './password-input';

export function RecoveryCodes() {
 const session=useSession(),status=useResource<any>('/auth/mfa/recovery',session.mfa);
 const [codes,setCodes]=useState<string[]>([]),[expires,setExpires]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function generate(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();setBusy(true);setError('');setCodes([]);
  try {const value=await api('/auth/mfa/recovery/codes',{method:'POST'});setCodes(value.codes);setExpires(value.expiresAt);status.reload();}
  catch(e:any){setError(e.message);}finally{setBusy(false);}
 }
 if(!session.mfa)return null;
 return <section className="card form-stack"><h2>Códigos de emergência</h2><p>Guarde os códigos em local seguro, separado do autenticador. Eles são apresentados somente nesta tela e não são enviados por e-mail.</p>{error&&<Message error>{error}</Message>}{status.data&&<p>Códigos disponíveis: {status.data.remaining}{status.data.expiresAt?' · validade: '+date(status.data.expiresAt):''}</p>}
 <form className="form-stack" onSubmit={generate}><label className="check"><input type="checkbox" required/><span>Entendo que gerar novos códigos cancela todos os anteriores.</span></label><button className="button secondary" disabled={busy}>{busy?'Gerando…':'Gerar novos códigos'}</button></form>
 {codes.length>0&&<div role="status"><p><strong>Copie e guarde agora.</strong> Estes códigos não poderão ser consultados novamente.</p><pre className="setup-secret">{codes.join('\n')}</pre><p>Validade: {date(expires)}</p><button className="text-button" onClick={()=>setCodes([])}>Já guardei, ocultar códigos</button></div>}
 <p className="help">A operação exige confirmação recente de senha e autenticador e uma política municipal homologada.</p></section>;
}

export function RecoveryPolicySettings() {
 const resource=useResource<any>('/admin/mfa-recovery-policy'),session=useSession();
 const [error,setError]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 async function save(event:FormEvent<HTMLFormElement>){event.preventDefault();const f=new FormData(event.currentTarget);setBusy(true);setError('');setMessage('');try{await api('/admin/mfa-recovery-policy',{method:'POST',body:{approved:f.has('approved'),reference:f.get('reference'),count:Number(f.get('count')),validityDays:Number(f.get('days'))}});setMessage('Política registrada.');resource.reload();}catch(e:any){setError(e.message);}finally{setBusy(false);}}
 return <><Heading eyebrow="Configuração autorizada" title="Recuperação do autenticador"/><p>A Prefeitura deve aprovar o procedimento antes de habilitá-lo. Desabilitar a política bloqueia a geração e a utilização de códigos.</p>{(error||resource.error)&&<Message error>{error||resource.error}</Message>}{message&&<Message>{message}</Message>}{resource.data&&session.has('settings.edit')&&<form key={JSON.stringify(resource.data)} className="card form-stack" onSubmit={save}><label>Referência da política homologada<textarea name="reference" required minLength={10} maxLength={500} defaultValue={resource.data.reference||''}/></label><label>Quantidade de códigos por geração<input name="count" type="number" required min={2} max={20} defaultValue={resource.data.count||''}/></label><label>Validade dos códigos, em dias<input name="days" type="number" required min={1} max={3650} defaultValue={resource.data.validityDays||''}/></label><label className="check"><input type="checkbox" name="approved" defaultChecked={resource.data.approved===true}/><span>Procedimento e parâmetros homologados pelo Município</span></label><button className="button" disabled={busy}>Salvar política</button></form>}</>;
}

export function RecoverAuthenticator() {
 const [error,setError]=useState(''),[success,setSuccess]=useState(''),[busy,setBusy]=useState(false);
 async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();const form=event.currentTarget,f=new FormData(form);setBusy(true);setError('');try{const result=await api('/auth/mfa/recovery',{method:'POST',body:{email:f.get('email'),password:f.get('password'),code:String(f.get('code')).trim()}});sessionStorage.removeItem('csrf');form.reset();setSuccess(result.message);}catch(e:any){setError(e.message);}finally{setBusy(false);}}
 return <><PublicHeader/><main id="conteudo" className="container legal-page"><Heading eyebrow="Segurança da conta" title="Recuperar autenticador"/><p>Use sua senha e um código de emergência guardado anteriormente. A recuperação cancela as sessões, o autenticador e os códigos antigos. Depois, será necessário configurar um novo autenticador.</p>{error&&<Message error>{error}</Message>}{success?<Message>{success} <Link href="/login">Acessar minha conta</Link></Message>:<form className="card form-stack" onSubmit={submit}><label>E-mail<input name="email" type="email" required maxLength={254} autoComplete="username"/></label><label>Sua senha<PasswordInput name="password" required maxLength={128} autoComplete="current-password"/></label><label>Código de emergência<input name="code" required minLength={32} maxLength={32} pattern="[A-Za-z0-9_-]{32}" autoComplete="off" autoCapitalize="none" spellCheck={false}/></label><button className="button" disabled={busy}>{busy?'Verificando…':'Recuperar autenticador'}</button></form>}<p>Se não possui um código de emergência válido, procure o atendimento responsável. A recuperação de senha por e-mail não substitui o segundo fator.</p><Link href="/login">Voltar ao acesso</Link></main><Footer/></>;
}
