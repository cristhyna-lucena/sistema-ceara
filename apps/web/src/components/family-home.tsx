'use client';
import Link from 'next/link';
import { date } from '../lib/api';
import { useResource } from '../lib/resource';
import { useSession } from './session';
import { Loading, Message } from './ui';

type App = { id: string; protocol?: string | null; status: string; submittedAt?: string | null; createdAt: string; beneficiaryId: string; requestKind?: string | null };
type Person = { id: string; displayName?: string; fullName?: string };
type Note = { id: string; title: string; createdAt: string; readAt?: string | null; applicationId?: string | null };

const STEPS = ['Pedido enviado', 'Conferência dos documentos', 'Aprovação', 'Carteira pronta'];

/** Em que etapa o pedido está, o que a família vê e o que precisa fazer. */
function stage(a: App): { done: number; now?: number; alert?: boolean; title: string; text: string; action?: { label: string; href: string } } {
 const open = { label: 'Abrir o pedido', href: '/cidadao/solicitacoes/' + a.id };
 switch (a.status) {
  case 'DRAFT': return { done: 0, now: 0, alert: true, title: 'Pedido ainda não enviado', text: 'Falta terminar o cadastro e enviar os documentos. A Prefeitura só começa a análise depois do envio.', action: { label: 'Continuar o pedido', href: open.href } };
  case 'SUBMITTED': return { done: 1, now: 1, title: 'Na fila da Prefeitura', text: 'Recebemos o pedido. Ele entra em análise pela ordem de chegada. Você não precisa fazer nada agora.', action: open };
  case 'IN_REVIEW': return { done: 1, now: 1, title: 'Em análise pela Prefeitura', text: 'A equipe está conferindo os documentos. Se faltar alguma coisa, avisamos aqui e por e-mail.', action: open };
  case 'NEEDS_COMPLEMENT': return { done: 1, now: 1, alert: true, title: 'A Prefeitura pediu um complemento', text: 'Falta algum documento ou informação. Veja o que foi pedido e envie para o pedido seguir.', action: { label: 'Ver o que falta', href: open.href } };
  case 'APPROVED': return { done: 3, now: 3, title: 'Pedido aprovado', text: 'A carteira está sendo emitida. Ela aparece aqui assim que ficar pronta.', action: open };
  case 'ISSUED': return { done: 4, title: 'Carteira pronta', text: 'Você pode baixar em PDF, salvar no celular ou mostrar o QR Code.', action: { label: 'Ver a carteira', href: '/cidadao/carteiras' } };
  case 'REJECTED': return { done: 2, alert: true, title: 'Pedido não aprovado', text: 'Veja o motivo informado pela Prefeitura. Você pode fazer um novo pedido com os documentos corrigidos.', action: open };
  default: return { done: 0, title: 'Pedido', text: '', action: open };
 }
}

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase();
const longDate = (v?: string | null) => v ? new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/Fortaleza' }).format(new Date(v)) : '';

function Tracker({ app, name }: { app: App; name: string }) {
 const s = stage(app);
 return <article className={'tracker' + (s.alert ? ' tracker-alert' : '')} aria-labelledby={'t-' + app.id}>
  <header className="tracker-head">
   <span className="tracker-avatar" aria-hidden="true">{initials(name)}</span>
   <div><h2 id={'t-' + app.id}>{name}</h2><p>{app.protocol ? `Pedido ${app.protocol}` : 'Pedido em rascunho'}{app.submittedAt ? ` · enviado em ${longDate(app.submittedAt)}` : ''}</p></div>
   <span className={'tracker-state' + (s.alert ? ' alert' : s.done === 4 ? ' ok' : '')}>{s.title}</span>
  </header>
  {app.status !== 'REJECTED' && <ol className="timeline">
   {STEPS.map((label, i) => <li key={label} className={i < s.done ? 'done' : i === s.now ? (s.alert ? 'now alert' : 'now') : ''} aria-current={i === s.now ? 'step' : undefined}>
    <span className="timeline-dot" aria-hidden="true">{i < s.done ? '✓' : i + 1}</span>
    <span className="timeline-label">{label}{i === 0 && app.submittedAt && <small>{longDate(app.submittedAt)}</small>}{i === s.now && <small>{s.alert ? 'Precisa de você' : 'Acontecendo agora'}</small>}</span>
   </li>)}
  </ol>}
  <div className="tracker-foot"><p>{s.text}</p>{s.action && <Link className={s.alert ? 'button' : 'button secondary'} href={s.action.href}>{s.action.label}</Link>}</div>
 </article>;
}

function Start() {
 return <section className="family-start" aria-labelledby="start-title">
  <div><h2 id="start-title">Como pedir a carteira</h2><p>O pedido é gratuito e feito todo por aqui. Pode ser para você ou para alguém sob sua responsabilidade.</p></div>
  <ol className="start-steps">
   <li><strong>Cadastre a pessoa</strong><span>Nome, data de nascimento e o seu vínculo com ela.</span></li>
   <li><strong>Envie os documentos</strong><span>Foto, documento de identidade e o laudo ou relatório médico.</span></li>
   <li><strong>Acompanhe aqui</strong><span>Avisamos por e-mail a cada etapa, até a carteira ficar pronta.</span></li>
  </ol>
  <Link className="button" href="/cidadao/beneficiarios">Começar o pedido</Link>
 </section>;
}

export function FamilyHome() {
 const session = useSession(); const first = session.user.name.split(' ')[0];
 const apps = useResource<App[]>('/applications', session.has('applications.list'));
 const people = useResource<Person[]>('/beneficiaries', session.has('beneficiaries.list'));
 const notes = useResource<Note[]>('/notifications');
 const nameOf = (id: string) => { const p = people.data?.find(x => x.id === id); return p?.displayName || p?.fullName || 'Pessoa cadastrada'; };
 // Um cartão por pessoa: o pedido mais recente de cada uma.
 const latest = Object.values((apps.data || []).reduce<Record<string, App>>((acc, a) => { const cur = acc[a.beneficiaryId]; if (!cur || new Date(a.createdAt) > new Date(cur.createdAt)) acc[a.beneficiaryId] = a; return acc; }, {}));
 const intro = latest.length === 1 ? `Acompanhe aqui o pedido da carteira de ${nameOf(latest[0].beneficiaryId).split(' ')[0]}.` : `Acompanhe aqui os pedidos das ${latest.length} pessoas que você acompanha.`;
 return <div className="family-home">
  <header className="dash-hello"><h1>Olá, {first}</h1><p>{latest.length ? intro : 'Aqui você pede e acompanha a Carteira da Pessoa com TEA.'}</p></header>
  {apps.error && <Message error>{apps.error}</Message>}
  <div className="family-grid">
   <div className="family-main">{!apps.data || !people.data ? <Loading/> : latest.length ? latest.map(a => <Tracker key={a.id} app={a} name={nameOf(a.beneficiaryId)}/>) : <Start/>}
    {latest.length > 0 && <p className="family-more"><Link href="/cidadao/beneficiarios">Cadastrar outra pessoa</Link> · <Link href="/cidadao/solicitacoes">Ver todos os pedidos</Link></p>}
   </div>
   <aside className="family-side">
    <section className="side-card"><h2>Últimos avisos</h2>
     {!notes.data ? <p className="muted">Carregando…</p> : notes.data.length ? <ul className="notes">{notes.data.slice(0, 4).map(n => <li key={n.id} className={n.readAt ? '' : 'unread'}><strong>{n.title}</strong><small>{date(n.createdAt)}</small></li>)}</ul> : <p className="muted">Nenhum aviso ainda. Quando o pedido andar, avisamos aqui e por e-mail.</p>}
     <Link className="side-link" href="/cidadao/notificacoes">Ver todos os avisos</Link>
    </section>
    <section className="side-card"><h2>Precisa de ajuda?</h2><p>Atendimento na Prefeitura de segunda a sexta, das 8h às 14h, ou pelo telefone <a href="tel:+558836531777">(88) 3653-1777</a>.</p></section>
   </aside>
  </div>
 </div>;
}
