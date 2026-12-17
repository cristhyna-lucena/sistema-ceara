'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { api, Grant, User } from '../lib/api';
import { Brand, Loading, Message } from './ui';
type Session = { assisted?: boolean; user: User; grants: Grant[]; roles: string[]; mfa: boolean; has: (code: string) => boolean; refresh: () => void };
const Context = createContext<Session | null>(null);
export function useSession() { const session = useContext(Context); if (!session) throw new Error('Sessão indisponível.'); return session; }
export function Protected({ children, internal = false }: { children: React.ReactNode; internal?: boolean }) {
 const [data, setData] = useState<{ assisted?: boolean; user: User; grants: Grant[]; roles: string[]; mfa: boolean } | null>(null); const [error, setError] = useState(''); const [revision, setRevision] = useState(0); const [menu, setMenu] = useState(true); const router = useRouter(); const path = usePathname();
 useEffect(() => { let current = true; Promise.all([api<User>('/me'), api('/me/permissions')]).then(([user, permissions]) => { if (current) setData({ assisted:permissions.assisted, user, grants: permissions.grants, roles: permissions.roles, mfa: permissions.mfaVerified }); }).catch(e => { if (e.status === 401) router.replace('/login'); else if (current) setError(e.message); }); return () => { current = false; }; }, [revision, router]);
 useEffect(() => { const expired = () => { setData(null); sessionStorage.removeItem('csrf'); sessionStorage.removeItem('assisted-id'); router.replace('/login'); }; window.addEventListener('ciptea:session-expired', expired); return () => window.removeEventListener('ciptea:session-expired', expired); }, [router]);
 useEffect(() => { if((data?.assisted || sessionStorage.getItem('assisted-id')) && path !== '/superadmin/assistido') router.replace('/superadmin/assistido'); }, [path, router, data?.assisted]);
 useEffect(() => { if (localStorage.getItem('menu-lateral') === 'fechado' || window.matchMedia('(max-width: 900px)').matches) setMenu(false); }, []);
 if (!data) return <div className="container"><Brand/>{error ? <Message error>{error}</Message> : <Loading/>}</div>;
 if (internal && data.user.context !== 'INTERNAL') return <main id="conteudo" className="container legal-page"><Message error>Esta área é exclusiva da equipe municipal.</Message><Link href="/cidadao">Voltar para minha conta</Link></main>;
 const has = (code: string) => data.grants.some(g => g.code === code);
 const links: string[][] = internal ? [
  ['/admin', 'Painel', '', 'Atendimento'], ['/admin/solicitacoes', 'Solicitações', 'applications.list', 'Atendimento'], ['/admin/vinculos', 'Conferência de vínculos', 'links.list', 'Atendimento'],
  ['/admin/carteiras', 'Carteiras emitidas', 'cards.list', 'Atendimento'], ['/admin/crachas', 'Crachás', 'badges.list', 'Atendimento'], ['/admin/relatorios', 'Relatórios', 'reports.view', 'Atendimento'],
  ['/admin/configuracoes/documentos', 'Documentos exigidos', 'document_types.list', 'Configurações'], ['/admin/configuracoes/emissao', 'Regras de emissão', 'settings.view', 'Configurações'],
  ['/admin/configuracoes/carteiras', 'Renovação e segunda via', 'settings.view', 'Configurações'], ['/admin/configuracoes/modelos', 'Modelos das carteiras', 'card_templates.list', 'Configurações'],
  ['/admin/configuracoes/textos', 'Termos e privacidade', 'legal.view', 'Configurações'], ['/admin/configuracoes/acesso-assistido', 'Política de suporte', 'settings.view', 'Configurações'],
  ['/admin/usuarios', 'Usuários', 'users.list', 'Administração'], ['/admin/perfis', 'Perfis de acesso', 'roles.list', 'Administração'],
  ['/superadmin/assistido', 'Acesso assistido', 'impersonation.start', 'Administração'],
  ...(data.roles.includes('SUPERADMIN') ? [['/superadmin', 'Painel técnico', 'dashboard.view', 'Administração']] : []),
 ] : [['/cidadao', 'Visão geral', '', ''], ['/cidadao/beneficiarios', 'Beneficiários', 'beneficiaries.list', ''], ['/cidadao/solicitacoes', 'Solicitações', 'applications.list', ''], ['/cidadao/carteiras', 'Carteiras', 'cards.list', ''], ['/cidadao/notificacoes', 'Notificações', 'notifications.list', ''], ['/cidadao/perfil', 'Minha conta', '', '']];
 const visible = links.filter(([, , permission]) => !permission || has(permission));
 const groups = visible.reduce<[string, string[][]][]>((acc, link) => { const last = acc[acc.length - 1]; if (last && last[0] === link[3]) last[1].push(link); else acc.push([link[3], [link]]); return acc; }, []);
 function toggleMenu() { setMenu(open => { localStorage.setItem('menu-lateral', open ? 'fechado' : 'aberto'); return !open; }); }
 async function logout() { try { await api('/auth/logout', { method: 'POST' }); } finally { sessionStorage.removeItem('csrf'); sessionStorage.removeItem('assisted-id'); router.replace('/login'); } }
 const active = (href: string) => ['/cidadao', '/admin', '/superadmin'].includes(href) ? path === href : path.startsWith(href);
 return <Context.Provider value={{ ...data, has, refresh: () => setRevision(v => v + 1) }}><div className={menu ? "workspace" : "workspace menu-fechado"}><aside className="sidebar" id="menu-lateral" hidden={!menu}><Brand/><p className="sidebar-area">{internal ? 'Gestão municipal' : 'Área do cidadão'}</p><nav aria-label="Minha área">{groups.map(([group, items]) => <div className="sidebar-group" key={group || 'principal'}>{group && <p className="sidebar-group-title">{group}</p>}{items.map(([href, label]) => <Link aria-current={active(href) ? 'page' : undefined} className={active(href) ? 'active' : ''} key={href} href={href}>{label}</Link>)}</div>)}</nav><div className="sidebar-bottom"><Link href="/ajuda">Preciso de ajuda</Link><button onClick={logout}>Sair da conta</button></div></aside><div className="workspace-main"><header className="workspace-header"><span className="header-left"><button type="button" className="menu-toggle" onClick={toggleMenu} aria-expanded={menu} aria-controls="menu-lateral" title={menu ? "Fechar menu" : "Abrir menu"}><span aria-hidden="true" className="menu-icon"/><span className="sr-only">{menu ? "Fechar menu" : "Abrir menu"}</span></button><span>CIPTEA Digital <span className="muted">/ {internal ? 'Administração' : 'Minha área'}</span></span></span><span className="user-chip">{data.user.name.split(' ')[0]}</span></header><main id="conteudo" className="workspace-content">{children}</main><footer className="workspace-footer">Município de Ibiapina / CE · Acesso restrito</footer></div></div></Context.Provider>;
}
