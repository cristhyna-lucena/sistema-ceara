'use client';
import Link from 'next/link';
import { useState } from 'react';
import { statusLabels } from '../lib/api';
import { useResource } from '../lib/resource';
import { useSession } from './session';
import { Empty, Loading, Message } from './ui';

type Row = { id: string; protocol?: string | null; status: string; submittedAt?: string | null; createdAt: string; assignedTo?: string | null; requestKind?: string | null };
type Filter = 'todos' | 'comigo' | 'sem';

const tone: Record<string, string> = { SUBMITTED: 'novo', IN_REVIEW: 'analise', NEEDS_COMPLEMENT: 'complemento', APPROVED: 'pronto', ISSUED: 'pronto', REJECTED: 'encerrado' };

function ago(value?: string | null) {
 if (!value) return 'Ainda não enviado';
 const days = Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000);
 return days <= 0 ? 'Enviado hoje' : days === 1 ? 'Enviado ontem' : `Enviado há ${days} dias`;
}
function greeting() { const h = Number(new Intl.DateTimeFormat('pt-BR', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/Fortaleza' }).format(new Date())); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; }
function today() { const s = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Fortaleza' }).format(new Date()); return s.charAt(0).toUpperCase() + s.slice(1); }
const kindLabel = (k?: string | null) => k === 'RENEW' ? 'Renovação' : k === 'REISSUE' ? 'Segunda via' : 'Primeira carteira';

/** Itens que precisam estar prontos para as famílias poderem pedir a carteira. */
function Readiness() {
 const session = useSession();
 const legal = useResource<{ kind: string }[]>('/legal/current', session.has('legal.view'));
 const docs = useResource<{ active: boolean }[]>('/document-types', session.has('document_types.list') || session.has('settings.view'));
 const models = useResource<{ active: boolean }[]>('/admin/card-templates', session.has('card_templates.list'));
 const items = [
  { label: 'Documentos exigidos', href: '/admin/configuracoes/documentos', show: session.has('document_types.list') || session.has('settings.view'), data: docs.data, ok: (docs.data || []).some(d => d.active), done: () => `${(docs.data || []).filter(d => d.active).length} documentos cadastrados`, todo: 'Nenhum documento cadastrado', action: 'Cadastrar documentos' },
  { label: 'Termo de adesão', href: '/admin/configuracoes/textos', show: session.has('legal.view'), data: legal.data, ok: (legal.data || []).some(l => l.kind === 'TERMS'), done: () => 'Versão publicada', todo: 'Nenhuma versão publicada', action: 'Escrever termo' },
  { label: 'Política de privacidade', href: '/admin/configuracoes/textos', show: session.has('legal.view'), data: legal.data, ok: (legal.data || []).some(l => l.kind === 'PRIVACY'), done: () => 'Versão publicada', todo: 'Nenhuma versão publicada', action: 'Escrever política' },
  { label: 'Modelo da carteira', href: '/admin/configuracoes/modelos', show: session.has('card_templates.list'), data: models.data, ok: (models.data || []).some(m => m.active), done: () => 'Modelo ativo', todo: 'Nenhum modelo ativo', action: 'Configurar modelo' },
 ].filter(i => i.show);
 if (!items.length || items.some(i => !i.data)) return null;
 const ready = items.filter(i => i.ok).length;
 if (ready === items.length) return null;
 return <section className="readiness" aria-labelledby="readiness-title">
  <div className="readiness-head">
   <div><h2 id="readiness-title">Falta pouco para abrir os pedidos das famílias</h2><p>O cadastro só é liberado quando estes itens estiverem prontos.</p></div>
   <span className="readiness-count">{ready} de {items.length} concluído{ready === 1 ? '' : 's'}</span>
  </div>
  <div className="readiness-bar" aria-hidden="true"><span style={{ width: `${(ready / items.length) * 100}%` }}/></div>
  <ol className="readiness-list">
   {items.map(i => <li key={i.label} className={i.ok ? 'ok' : ''}>
    <span className="readiness-mark" aria-hidden="true">{i.ok ? '✓' : ''}</span>
    <span className="readiness-text"><strong>{i.label}</strong><small>{i.ok ? i.done() : i.todo}</small></span>
    {!i.ok && <Link className="button small" href={i.href}>{i.action}</Link>}
   </li>)}
  </ol>
 </section>;
}

function QueueRows({ rows, me }: { rows: Row[]; me: string }) {
 return <ul className="queue-list">
  {rows.map(row => {
   const mine = row.assignedTo === me;
   const who = row.assignedTo ? (mine ? 'Com você' : 'Com outro analista') : 'Sem responsável';
   return <li key={row.id}>
    <Link href={'/admin/solicitacoes/' + row.id} className="queue-row">
     <span className="queue-main"><strong>{row.protocol || 'Rascunho'}</strong><small>{kindLabel(row.requestKind)} · {who}</small></span>
     <span className="queue-when">{ago(row.submittedAt)}</span>
     <span className={`pill pill-${tone[row.status] || 'neutro'}`}>{statusLabels[row.status] || row.status}</span>
     <span className="queue-open">Abrir</span>
    </Link>
   </li>;
  })}
 </ul>;
}

/** Fila com filtros rápidos: todos, comigo e sem responsável. */
export function QueuePanel({ limit, title = 'Fila de atendimento' }: { limit?: number; title?: string }) {
 const session = useSession(); const [filter, setFilter] = useState<Filter>('todos');
 const rows = useResource<Row[]>('/admin/applications?limit=100', session.has('applications.list'));
 if (!session.has('applications.list')) return null;
 const open = (rows.data || []).filter(r => !['DRAFT', 'ISSUED', 'REJECTED'].includes(r.status));
 const shown = open.filter(r => filter === 'todos' || (filter === 'comigo' ? r.assignedTo === session.user.id : !r.assignedTo));
 const list = limit ? shown.slice(0, limit) : shown;
 return <section className="queue-panel" aria-labelledby="queue-title">
  <div className="queue-head">
   <h2 id="queue-title">{title}</h2>
   <div className="segmented" role="group" aria-label="Filtrar pedidos">
    {([['todos', 'Todos'], ['comigo', 'Comigo'], ['sem', 'Sem responsável']] as const).map(([key, label]) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>)}
   </div>
  </div>
  {rows.error && <Message error>{rows.error}</Message>}
  {!rows.data ? <Loading/> : list.length ? <QueueRows rows={list} me={session.user.id}/> : <Empty title={filter === 'todos' ? 'Nenhum pedido aguardando.' : 'Nenhum pedido neste filtro.'}>Quando uma família enviar um pedido, ele aparece aqui.</Empty>}
  {limit && shown.length > limit && <Link className="queue-more" href="/admin/solicitacoes">Ver todos os {shown.length} pedidos</Link>}
 </section>;
}

function Counters() {
 const session = useSession();
 const rows = useResource<Row[]>('/admin/applications?limit=100', session.has('applications.list'));
 if (!rows.data) return null;
 const week = Date.now() - 7 * 86_400_000;
 const waiting = rows.data.filter(r => r.status === 'SUBMITTED');
 const late = waiting.filter(r => r.submittedAt && new Date(r.submittedAt).getTime() < Date.now() - 5 * 86_400_000).length;
 const cards = [
  { n: waiting.length + rows.data.filter(r => r.status === 'IN_REVIEW').length, label: 'Aguardando análise', note: late ? `${late} há mais de 5 dias` : 'nenhum atrasado', alert: late > 0 },
  { n: rows.data.filter(r => r.status === 'NEEDS_COMPLEMENT').length, label: 'Família corrigindo', note: 'pedido de complemento' },
  { n: rows.data.filter(r => r.status === 'APPROVED').length, label: 'Prontas para emitir', note: `${rows.data.filter(r => r.status === 'APPROVED' && new Date(r.createdAt).getTime() > week).length} desta semana` },
 ];
 return <div className="counters">{cards.map(c => <div key={c.label} className={'counter' + (c.alert ? ' alert' : '')}><span className="counter-label">{c.label}</span><strong>{c.n}</strong><small>{c.note}</small></div>)}</div>;
}

export function Dashboard() {
 const session = useSession(); const first = session.user.name.split(' ')[0];
 return <div className="dashboard">
  <header className="dash-hello"><h1>{greeting()}, {first}</h1><p>{today()}. Veja o que precisa da sua atenção hoje.</p></header>
  <Readiness/>
  {session.has('applications.list') ? <><Counters/><QueuePanel limit={6}/></> : <Empty title="Seu acesso está configurado.">Use o menu ao lado para abrir as áreas liberadas para o seu perfil.</Empty>}
 </div>;
}
