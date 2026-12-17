'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LegalContent } from './legal-content';
import { api } from '../lib/api';
import { Footer, Heading, Loading, Message, PublicHeader } from './ui';
const STEPS: [string, string, string][] = [
 ['01', 'Crie sua conta', 'Cadastre-se com seu e-mail e confirme o acesso. Leva poucos minutos.'],
 ['02', 'Faça a solicitação', 'Informe os dados da pessoa com TEA, envie a foto e os documentos pedidos.'],
 ['03', 'Acompanhe a análise', 'A equipe da Prefeitura confere tudo. Se faltar algo, você é avisado e corrige pelo sistema.'],
 ['04', 'Receba a carteira', 'Com o pedido aprovado e a carteira emitida, ela fica disponível no portal e no aplicativo.'],
];
const BENEFITS: [string, string][] = [
 ['Prioridade no atendimento', 'Ajuda a garantir atendimento prioritário em serviços públicos e privados, em especial saúde, educação e assistência social.'],
 ['Identificação rápida', 'Dispensa explicar o diagnóstico a cada atendimento: a carteira identifica a pessoa com TEA.'],
 ['Autenticidade verificável', 'Cada carteira tem um QR Code que permite conferir se ela é válida, sem expor dados de saúde.'],
];
function CardPreview() {
 return <figure className="card-preview" aria-label="Ilustração de uma carteira CIPTEA Digital">
  <div className="card-preview-top"><span className="card-preview-symbol" aria-hidden="true">∞</span><span><strong>CIPTEA</strong><small>Prefeitura Municipal de Ibiapina · CE</small></span></div>
  <div className="card-preview-body"><span className="card-preview-photo" aria-hidden="true"/><span className="card-preview-lines" aria-hidden="true"><i/><i/><i/><i/></span><span className="card-preview-qr" aria-hidden="true"/></div>
  <figcaption>Carteira de Identificação da Pessoa com Transtorno do Espectro Autista · ilustração</figcaption>
 </figure>;
}
export function Landing() { return <><PublicHeader/><main id="conteudo" className="landing">
 <section className="landing-hero"><div className="container landing-hero-grid">
  <div>
   <h1>Identificação que acolhe. <em>Cuidado que aproxima.</em></h1>
   <p className="hero-text">Solicite e acompanhe pela internet a Carteira de Identificação da Pessoa com Transtorno do Espectro Autista (CIPTEA), sem custo, pelo computador ou pelo celular.</p>
   <div className="hero-actions"><Link className="button" href="/cidadao">Solicitar carteira</Link><Link className="button secondary" href="/cidadao/solicitacoes">Acompanhar meu pedido</Link></div>
   <p className="hero-note">Para a própria pessoa com TEA ou seu responsável legal.</p>
  </div>
  <CardPreview/>
 </div></section>
 <section className="landing-section" aria-labelledby="como-funciona"><div className="container">
  <h2 id="como-funciona">Como funciona</h2>
  <ol className="steps-grid">{STEPS.map(([n, title, text]) => <li key={n}><span className="step-number">{n}</span><h3>{title}</h3><p>{text}</p></li>)}</ol>
 </div></section>
 <section className="landing-section landing-section-alt" aria-labelledby="o-que-e"><div className="container about-grid">
  <div><p className="eyebrow">Direito garantido por lei</p><h2 id="o-que-e">O que é a CIPTEA?</h2>
   <p>A CIPTEA foi criada pela Lei federal nº 13.977/2020 (Lei Romeo Mion) para garantir atenção integral, pronto atendimento e prioridade à pessoa com Transtorno do Espectro Autista. Em Ibiapina, a solicitação é feita por este portal, de forma gratuita.</p></div>
  <ul className="benefits">{BENEFITS.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ul>
 </div></section>
 <section className="landing-section" aria-labelledby="o-que-precisa"><div className="container needs-grid">
  <div><p className="eyebrow">Antes de começar</p><h2 id="o-que-precisa">O que você vai precisar</h2><p className="muted">A lista completa de documentos aparece no próprio cadastro, conforme as regras da Prefeitura.</p></div>
  <ul className="needs">
   <li><strong>Um e-mail</strong> para criar a conta e receber os avisos.</li>
   <li><strong>Dados da pessoa com TEA</strong> e, se for o caso, do responsável.</li>
   <li><strong>Uma foto recente</strong> da pessoa com TEA, de frente.</li>
   <li><strong>Os documentos pedidos</strong>, em foto ou PDF legível.</li>
  </ul>
 </div></section>
 <section className="intro-band"><div className="container intro-inner"><h2>Ficou com dúvida? A equipe da Prefeitura ajuda você.</h2><Link className="button secondary" href="/ajuda">Preciso de orientação</Link></div></section>
</main><Footer/></>; }
export function LegalPage({ kind }: { kind: 'TERMS' | 'PRIVACY' }) {
 const [versions, setVersions] = useState<any[] | null>(null); const [error, setError] = useState('');
 useEffect(() => { api<any[]>('/legal/current').then(setVersions).catch(e => setError(e.message)); }, []);
 const current = versions?.find(v => v.kind === kind);
 return <><PublicHeader/><main id="conteudo" className="container legal-page"><Heading eyebrow="Transparência" title={kind === 'TERMS' ? 'Termo de adesão' : 'Política de privacidade'}/>{error ? <Message error>{error}</Message> : versions === null ? <Loading/> : current ? <article className="paper legal-public"><p className="paper-meta">Versão {current.version}, em vigor desde {new Date(current.publishedAt).toLocaleDateString('pt-BR')}</p><LegalContent content={current.content} format={current.format}/></article> : <Message>Este documento ainda não foi publicado pela Prefeitura.</Message>}</main><Footer/></>;
}
export function HelpPage() { return <><PublicHeader/><main id="conteudo" className="container legal-page"><Heading eyebrow="Estamos aqui para orientar" title="Como podemos ajudar?"/><div className="cards-grid"><article className="card"><h2>Como começar</h2><p>Crie sua conta, confirme o e-mail e cadastre a pessoa beneficiária. O vínculo com um responsável precisa ser conferido pela equipe.</p><Link className="text-link" href="/cadastro">Criar minha conta</Link></article><article className="card"><h2>Acompanhar um pedido</h2><p>Entre na sua conta para consultar o andamento e as orientações. Se houver pedido de complemento, leia os detalhes antes de reenviar.</p><Link className="text-link" href="/cidadao/solicitacoes">Acompanhar solicitação</Link></article><article className="card"><h2>Atendimento municipal</h2><p>Prefeitura Municipal de Ibiapina<br/>Rua Deputado Fernando Melo, S/N, Centro</p><p>Telefone: <a href="tel:+558836531777">(88) 3653-1777</a><br/>Segunda a sexta, das 8h às 14h</p></article></div></main><Footer/></>; }
