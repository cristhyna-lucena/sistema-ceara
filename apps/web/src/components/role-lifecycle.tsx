'use client';
import { FormEvent, useState } from 'react';
import { api } from '../lib/api';
import { useSession } from './session';
import { Message } from './ui';
export function RoleLifecycle({role,blocked,onChanged}:{role:any;blocked:boolean;onChanged:()=>void}) {
 const session=useSession();const [error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 async function change(event:FormEvent<HTMLFormElement>,action:'edit'|'clone'|'deactivate'){
  event.preventDefault();const data=new FormData(event.currentTarget);setBusy(true);setError('');setNotice('');
  try{await api('/admin/roles/'+role.id+(action==='edit'?'':'/'+action),{method:action==='edit'?'PATCH':'POST',...(action==='deactivate'?{}:{body:{name:data.get('name'),...(action==='clone'?{code:String(data.get('code')).toUpperCase()}:{})}})});setNotice(action==='clone'?'Perfil copiado sem atribuição a usuários.':action==='deactivate'?'Perfil desativado e sessões afetadas encerradas.':'Nome atualizado.');onChanged();}
  catch(e:any){setError(e.message);}finally{setBusy(false);}
 }
 if(blocked)return null;
 return <section className="form-stack"><h3>Administrar perfil</h3>{error&&<Message error>{error}</Message>}{notice&&<Message>{notice}</Message>}
 {session.has('roles.edit')&&<form onSubmit={e=>change(e,'edit')} className="inline-form"><label>Nome do perfil<input name="name" defaultValue={role.name} minLength={2} maxLength={100} required/></label><button className="button secondary" disabled={busy}>Atualizar nome</button></form>}
 {session.has('roles.clone')&&session.has('roles.create')&&session.has('roles.assign_permissions')&&role.active&&<form onSubmit={e=>change(e,'clone')} className="form-stack"><h3>Copiar perfil</h3><p>Cria um novo perfil com as mesmas permissões, sem atribuí-lo a nenhuma conta.</p><label>Nome da cópia<input name="name" required minLength={2} maxLength={100}/></label><label>Código da cópia<input name="code" required pattern="[A-Za-z][A-Za-z0-9_]{2,49}" maxLength={50}/></label><button className="button secondary" disabled={busy}>Criar cópia</button></form>}
 {session.has('roles.deactivate')&&role.active&&<form onSubmit={e=>change(e,'deactivate')} className="form-stack"><label className="check"><input type="checkbox" required/><span>Confirmo a desativação deste perfil e o encerramento das sessões dos usuários vinculados.</span></label><button className="button secondary" disabled={busy}>Desativar perfil</button></form>}
 {!role.active&&<Message>Perfil desativado. Ele não concede permissões e não pode ser atribuído a novas contas.</Message>}</section>;
}
