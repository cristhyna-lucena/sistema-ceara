'use client';
import {useEffect,useRef,useState} from 'react';
import {api} from '../lib/api';
import {useResource} from '../lib/resource';
import {useSession} from './session';
import {Message} from './ui';
import { roleLabel } from '../lib/labels';
export function UserMaintenance({id,onChanged,onClose}:{id:string;onChanged:()=>void;onClose:()=>void}){
 const session=useSession(),detail=useResource<any>('/admin/users/'+id,session.has('users.view')),roles=useResource<any[]>('/admin/roles?limit=100',session.has('roles.list'));
 const anchor=useRef<HTMLElement>(null);useEffect(()=>{anchor.current?.scrollIntoView({block:'start'});anchor.current?.querySelector('h2')?.focus({preventScroll:true});},[id]);
 const [error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),lock=useRef(false),row=detail.data;
 async function save(path:string,method:string,body:unknown){if(lock.current)return;lock.current=true;setBusy(true);setError('');setNotice('');try{await api(path,{method,body});setNotice('Conta atualizada. As sessões afetadas foram encerradas.');detail.reload();onChanged();}catch(e:any){setError(e.message);}finally{lock.current=false;setBusy(false);}}
 const blocked=!row||row.id===session.user.id||row.roles.some((r:any)=>r.protected);
 return <section ref={anchor} className="card form-stack"><h2 tabIndex={-1}>Manutenção da conta</h2>{[error,detail.error,roles.error].filter(Boolean).map((message,i)=><Message error key={i}>{message}</Message>)}{notice&&<Message>{notice}</Message>}{row&&<><p>{row.name} · {row.email} · {row.context==='INTERNAL'?'Equipe municipal':'Cidadão'}</p>{blocked&&<Message>Conta própria ou protegida: alterações administrativas indisponíveis neste formulário.</Message>}
 <p>Perfis atuais: {row.roles.map((r:any)=>roleLabel(r)+(r.active?'':' (inativo)')).join(', ')||'Nenhum'}</p>
 {session.has('users.edit')&&<form key={'name:'+row.authzVersion} className="form-stack" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void save('/admin/users/'+id,'PATCH',{name:String(f.get('name')).trim(),expectedAuthzVersion:row.authzVersion});}}><label>Nome da conta<input name="name" required minLength={2} maxLength={160} defaultValue={row.name} disabled={busy||blocked}/></label><button className="button" disabled={busy||blocked}>Salvar nome da conta</button></form>}
 {session.has('users.assign_roles')&&row.context==='INTERNAL'&&<form key={'roles:'+row.authzVersion} className="form-stack" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void save('/admin/users/'+id+'/roles','PUT',{roleIds:f.getAll('roleIds'),expectedAuthzVersion:row.authzVersion});}}><fieldset className="form-stack" disabled={busy||blocked||!roles.data}><legend>Perfis da equipe</legend>{roles.data?.filter(r=>r.active&&!r.protected).map(role=><label className="check" key={role.id}><input name="roleIds" type="checkbox" value={role.id} defaultChecked={row.roles.some((r:any)=>r.id===role.id)}/>{roleLabel(role)}</label>)}<label className="check"><input type="checkbox" name="confirmation" required/>Conferi os perfis selecionados e autorizo substituir as atribuições atuais e encerrar as sessões desta conta</label><button className="button secondary">Salvar perfis da conta</button></fieldset>{!session.has('roles.list')&&<p>Seu perfil não permite consultar a lista de perfis para esta operação.</p>}</form>}
 {row.context!=='INTERNAL'&&<p>A conta de cidadão mantém seu contexto. Este formulário não converte cidadãos em integrantes da equipe.</p>}</>}
 <button className="button secondary" disabled={busy} onClick={()=>detail.reload()}>Recarregar conta</button><button className="button secondary" disabled={busy} onClick={onClose}>Fechar manutenção</button></section>;
}
