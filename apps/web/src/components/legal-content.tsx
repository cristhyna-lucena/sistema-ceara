'use client';
import DOMPurify from 'dompurify';
import { useMemo } from 'react';

/** Mostra um texto legal: formatado (HTML limpo de novo no navegador) ou texto simples das versões antigas. */
export function LegalContent({ content, format }: { content: string; format?: string }) {
 const html = useMemo(() => format === 'HTML' && typeof window !== 'undefined' ? DOMPurify.sanitize(content, { USE_PROFILES: { html: true }, FORBID_TAGS: ['img', 'style', 'form', 'input', 'iframe'], FORBID_ATTR: ['class', 'id'] }) : '', [content, format]);
 if (format === 'HTML') return <div className="rich-content paper-text" dangerouslySetInnerHTML={{ __html: html }}/>;
 return <div className="paper-text">{content}</div>;
}
