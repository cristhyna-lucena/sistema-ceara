'use client';
import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '../lib/api';
import { Footer, Heading, Loading, Message, PublicHeader } from './ui';
import { PasswordInput } from './password-input';
type Mode = 'login' | 'cadastro' | 'recuperar-senha' | 'confirmar-email' | 'redefinir-senha' | 'aceitar-convite' | 'aceitar-convite-familia';
export function AuthPage({ mode }: { mode: Mode }) {
 const router = useRouter(); const [legal, setLegal] = useState<any[] | null>(null); const [error, setError] = useState(''); const [success, setSuccess] = useState(''); const [busy, setBusy] = useState(false); const [secret, setSecret] = useState('');
 useEffect(() => {
  let active = true;
  if (mode === 'cadastro' || mode === 'aceitar-convite-familia') api<any[]>('/legal/current').then(value => { if(active) setLegal(value); }).catch(e => { if(active) { setError(e.message); setLegal([]); } });
  return () => { active = false; };
 }, [mode]);
 useEffect(() => {
  if (!['confirmar-email','redefinir-senha','aceitar-convite','aceitar-convite-familia'].includes(mode)) return;
  const readInvitation = () => {
   if (!location.hash) return;
   const value = new URLSearchParams(location.hash.slice(1)).get('token') || '';
   setSecret(/^[A-Za-z0-9_-]{43}$/.test(value) ? value : ''); setError(''); setSuccess('');
   history.replaceState(history.state, '', location.pathname + location.search);
  };
  readInvitation(); window.addEventListener('hashchange',readInvitation);
  return () => window.removeEventListener('hashchange',readInvitation);
 }, [mode]);
 const titles: Record<Mode, string> = { login: 'Bem-vindo de volta.', cadastro: 'Crie sua conta.', 'recuperar-senha': 'Vamos recuperar seu acesso.', 'confirmar-email': 'Confirme seu e-mail.', 'redefinir-senha': 'Escolha uma nova senha.', 'aceitar-convite': 'Ative seu acesso.', 'aceitar-convite-familia': 'Ative sua conta de família.' };
 async function submit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault(); setError(''); setSuccess(''); setBusy(true); const fields = new FormData(event.currentTarget);
  try {
   if (mode === 'login') {
    const result = await api('/auth/login', { method: 'POST', body: { email: String(fields.get('email')).trim(), password: fields.get('password') } }); sessionStorage.setItem('csrf', result.csrfToken);
    const user = await api('/me'); router.replace(user.context === 'INTERNAL' ? '/admin' : '/cidadao');
   } else if (mode === 'cadastro') {
    const result = await api('/auth/register', { method: 'POST', body: { name: String(fields.get('name')).trim(), email: String(fields.get('email')).trim(), password: fields.get('password'), legalVersionIds: legal!.map(v => v.id) } }); setSuccess(result.message + ' Confira também a pasta de spam.');
   } else if (mode === 'recuperar-senha') {
    const result = await api('/auth/forgot-password', { method: 'POST', body: { email: String(fields.get('email')).trim() } }); setSuccess(result.message);
   } else if (mode === 'confirmar-email') { await api('/auth/verify-email', { method: 'POST', body: { token: secret } }); setSuccess('E-mail confirmado. Você já pode acessar sua conta.'); }
   else if (mode === 'aceitar-convite-familia') { await api('/auth/accept-family-invite', {method:'POST',body:{token:secret,password:fields.get('password'),legalVersionIds:legal!.map(v=>v.id)}}); setSuccess('Conta ativada. Entre com seu e-mail e sua senha.'); }
   else { await api(mode === 'aceitar-convite' ? '/auth/accept-invite' : '/auth/reset-password', { method: 'POST', body: { token: secret, password: fields.get('password') } }); setSuccess('Senha atualizada. Acesse sua conta com a nova senha.'); }
  } catch (e: any) { setError(e.message); } finally { setBusy(false); }
 }
 const blocked = (mode === 'cadastro' || mode === 'aceitar-convite-familia') && legal !== null && legal.length !== 2;
 return <><PublicHeader/><main id="conteudo" className="auth-layout container"><aside className="auth-aside"><p className="eyebrow">CUIDADO QUE IDENTIFICA</p><h2>Mais autonomia.<br/>Mais acolhimento.</h2><p>Acompanhe cada etapa da sua solicitação, com segurança e sem sair de casa.</p><div className="aside-rule"/><p className="small">Um serviço para pessoas com TEA e seus responsáveis em Ibiapina.</p></aside><section className="auth-card"><Heading eyebrow="CIPTEA DIGITAL" title={titles[mode]}/>{error && <Message error>{error}</Message>}{success && <Message>{success} <Link href="/login">Ir para o acesso</Link></Message>}
 {(mode === 'cadastro' || mode === 'aceitar-convite-familia') && legal === null ? <Loading/> : blocked ? <Message>O cadastro está em preparação. A Prefeitura precisa publicar o termo de adesão e a política de privacidade antes de receber novos pedidos.</Message> : !success && <form onSubmit={submit} className="form-stack">
 {mode === 'cadastro' && <label>Nome completo<input name="name" autoComplete="name" required minLength={2} maxLength={160}/></label>}
 {['login', 'cadastro', 'recuperar-senha'].includes(mode) && <label>E-mail<input name="email" type="email" autoComplete="email" required maxLength={254}/></label>}
 {['login', 'cadastro', 'redefinir-senha', 'aceitar-convite', 'aceitar-convite-familia'].includes(mode) && <label>Senha<PasswordInput name="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={mode === 'login' ? 1 : 12} maxLength={128}/>{mode !== 'login' && <span className="help">Use pelo menos 12 caracteres.</span>}</label>}
 {(mode === 'cadastro' || mode === 'aceitar-convite-familia') && <div className="legal-checks">{legal?.map(v => <label key={v.id} className="check"><input type="checkbox" required/><span>{v.kind === 'TERMS' ? 'Li e aceito o ' : 'Tomei ciência da '}<Link target="_blank" href={v.kind === 'TERMS' ? '/termos' : '/privacidade'}>{v.kind === 'TERMS' ? 'termo de adesão' : 'política de privacidade'}</Link>.</span></label>)}</div>}
 {['confirmar-email', 'redefinir-senha', 'aceitar-convite', 'aceitar-convite-familia'].includes(mode) && !secret ? <Message error>Este endereço não contém um link válido. Solicite novas instruções de acesso.</Message> : <button disabled={busy} className="button" type="submit">{busy ? 'Aguarde…' : ({ login: 'Entrar na minha conta', cadastro: 'Criar conta', 'recuperar-senha': 'Enviar instruções', 'confirmar-email': 'Confirmar meu e-mail', 'redefinir-senha': 'Salvar nova senha', 'aceitar-convite': 'Ativar meu acesso', 'aceitar-convite-familia': 'Ativar minha conta' }[mode])}<span aria-hidden="true">→</span></button>}
 </form>}
 {!success&&secret&&['aceitar-convite-familia','redefinir-senha','confirmar-email'].includes(mode)&&<div className="auth-links"><button type="button" className="button secondary" disabled={busy} onClick={()=>{window.location.assign('ciptea-ibiapina://'+mode+'#token='+secret);}}>Abrir no aplicativo instalado</button><p>Esta opção usa a versão própria instalada. No Expo Go, abra o aplicativo e cole o link completo do e-mail em “Recebi um link de ativação ou recuperação”.</p></div>}
 {mode === 'login' && <div className="auth-links"><Link href="/recuperar-autenticador">Perdi meu autenticador</Link><Link href="/recuperar-senha">Esqueci minha senha</Link><p>Ainda não tem conta? <Link href="/cadastro">Cadastre-se</Link></p></div>}</section></main><Footer/></>;
}
