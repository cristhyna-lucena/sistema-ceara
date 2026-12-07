'use client';
import Link from 'next/link';
export function Brand() { return <Link className="brand" href="/"><span className="brand-mark" aria-hidden="true">i</span><span><strong>IBIAPINA</strong><small>CIPTEA Digital · Ceará</small></span></Link>; }
export function PublicHeader() { return <header className="public-header"><div className="container header-inner"><Brand/><nav aria-label="Navegação principal"><Link href="/ajuda">Ajuda</Link><Link className="button secondary" href="/login">Acessar minha conta <span aria-hidden="true">↗</span></Link></nav></div></header>; }
export function Footer() { return <footer className="footer container"><span>Município de Ibiapina / CE</span><nav aria-label="Documentos legais"><Link href="/termos">Termo de adesão</Link><Link href="/privacidade">Privacidade</Link><Link href="/ajuda">Atendimento</Link></nav></footer>; }
export function Message({ children, error = false }: { children: React.ReactNode; error?: boolean }) { return <div className={`message ${error ? 'error' : ''}`} role={error ? 'alert' : 'status'}>{children}</div>; }
export function Heading({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: React.ReactNode }) { return <div className="page-heading">{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1>{children && <p className="muted">{children}</p>}</div>; }
export function Loading() { return <p className="loading" role="status">Carregando suas informações…</p>; }
export function Empty({ title, children }: { title: string; children?: React.ReactNode }) { return <div className="empty"><span className="empty-icon" aria-hidden="true">↗</span><h2>{title}</h2><p className="muted">{children}</p></div>; }
