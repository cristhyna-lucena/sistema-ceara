// Textos legais escritos no editor completo chegam em HTML; no aplicativo são mostrados como texto simples legível.
const entities: Record<string, string> = { '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
export function legalText(item: { content: string; format?: string }) {
 if (item.format !== 'HTML') return item.content;
 return item.content
  .replace(/<li[^>]*>/gi, '• ').replace(/<\/(p|h[1-4]|li|tr|blockquote)>/gi, '\n').replace(/<br\s*\/?>/gi, '\n').replace(/<\/t[hd]>/gi, '   ')
  .replace(/<[^>]+>/g, '').replace(/&(nbsp|amp|lt|gt|quot|#39);/g, m => entities[m]).replace(/\n{3,}/g, '\n\n').trim();
}
