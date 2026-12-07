'use client';
import {CardLifecycleForm} from './card-lifecycle';
import { useEffect, useState } from 'react';
import { api, date } from '../lib/api';
import { useResource } from '../lib/resource';
import { useSession } from './session';
import { Empty, Footer, Heading, Loading, Message, PublicHeader } from './ui';

const states: Record<string, string> = { PREPARING: 'Em preparação', GENERATING: 'Em emissão', ACTIVE: 'Emitida', REVOKED: 'Revogada', REPLACED: 'Substituída' };
export function CitizenCards() {
  const session = useSession();
  const cards = useResource<any[]>('/cards', session.has('cards.list'));
  const [error, setError] = useState('');
  async function download(id: string, type: 'pdf' | 'image') {
    setError('');
    try {
      const response = await fetch(`/api/v1/cards/${id}/${type}`, { cache: 'no-store', credentials: 'include' });
      if (!response.ok) throw new Error('A carteira não está disponível para download. Atualize a página ou tente novamente.');
      const blob = await response.blob(); const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url; link.download = `carteira.${type === 'pdf' ? 'pdf' : 'png'}`; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível baixar.'); }
  }
  return <><Heading title="Minhas carteiras">Consulte a situação e baixe as carteiras emitidas.</Heading>{error && <Message error>{error}</Message>}{cards.error && <Message error>{cards.error}</Message>}{cards.data ? cards.data.length ? cards.data.map(card => <article className="card" key={card.id}><h2>Carteira {card.number}</h2><p>{states[card.status] || 'Situação em conferência'}</p>{card.validUntil && <p>Validade: {card.validUntil.slice(0,10).split('-').reverse().join('/')}</p>}{card.status === 'ACTIVE' && <div className="form-actions">{session.has('cards.download_pdf') && <button className="button" onClick={() => download(card.id, 'pdf')}>Baixar PDF</button>}{session.has('cards.download_image') && <button className="button secondary" onClick={() => download(card.id, 'image')}>Baixar imagem</button>}</div>}<CardLifecycleForm id={card.id}/></article>) : <Empty title="Nenhuma carteira disponível.">As carteiras emitidas para os seus beneficiários aparecerão aqui.</Empty> : <Loading/>}</>;
}

export function VerifyCard() {
  const [result, setResult] = useState<{ status: string; number?: string } | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const raw = window.location.hash.slice(1);
    if (!/^[A-Za-z0-9_-]{43}$/.test(raw)) { setResult({ status: 'NOT_FOUND' }); return; }
    let active = true;
    api<{ status: string; number?: string }>('/verification', { method: 'POST', body: { token: raw } }).then(value => { if (active) setResult(value); }).catch(() => { if (active) setError('Não foi possível consultar a autenticidade. Tente novamente.'); });
    return () => { active = false; };
  }, []);
  const messages: Record<string, string> = { VALID: 'Carteira válida', EXPIRED: 'Carteira expirada', REVOKED: 'Carteira revogada', REPLACED: 'Carteira substituída', NOT_FOUND: 'Carteira não encontrada' };
  return <><PublicHeader/><main id="conteudo" className="container legal-page"><Heading eyebrow="CONSULTA DE AUTENTICIDADE" title="Verificação de carteira"/>{error ? <Message error>{error}</Message> : !result ? <Loading/> : <section className="card"><h2>{messages[result.status] || 'Verificação indisponível'}</h2>{result.number && <p>Número: {result.number}</p>}<p>Esta consulta não apresenta CPF, laudos ou informações clínicas.</p></section>}</main><Footer/></>;
}
