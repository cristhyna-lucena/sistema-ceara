import sanitizeHtml from 'sanitize-html';

/** Formatação permitida nos textos legais escritos no editor completo. Tudo o que não está aqui é removido. */
const options: sanitizeHtml.IOptions = {
 allowedTags: ['p', 'br', 'h1', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's', 'ul', 'ol', 'li', 'blockquote', 'a', 'hr', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'colgroup', 'col'],
 allowedAttributes: { a: ['href', 'target', 'rel'], th: ['colspan', 'rowspan'], td: ['colspan', 'rowspan'], ol: ['start'], p: ['style'], h1: ['style'], h2: ['style'], h3: ['style'], h4: ['style'], '*': [] },
 allowedStyles: { '*': { 'text-align': [/^(left|right|center|justify)$/] } },
 allowedSchemes: ['http', 'https', 'mailto', 'tel'],
 allowProtocolRelative: false,
 transformTags: { a: sanitizeHtml.simpleTransform('a', { target: '_blank', rel: 'noopener noreferrer' }), b: 'strong', i: 'em' },
};

export function cleanLegalHtml(html: string) { return sanitizeHtml(html, options).trim(); }

/** Texto sem marcação, para contar o tamanho real e para exibir em lugares que não aceitam formatação. */
export function legalPlainText(html: string) {
 return sanitizeHtml(html.replace(/<\/(p|h[1-4]|li|tr|blockquote)>/gi, '$&\n').replace(/<br\s*\/?>/gi, '\n'), { allowedTags: [], allowedAttributes: {} }).replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\n{3,}/g, '\n\n').trim();
}
