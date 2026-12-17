'use client';
// Converte um arquivo pronto (Word, PDF ou texto) em HTML para o editor. Tudo acontece no navegador.
const MAX = 15 * 1024 * 1024;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Texto simples vira parágrafos; linhas em maiúsculas curtas viram títulos de seção. */
export function textToHtml(text: string) {
 return text.replace(/\r\n?/g, '\n').split(/\n{2,}/).map(block => {
  const lines = block.split('\n').map(l => l.trim()).filter(Boolean); if (!lines.length) return '';
  const first = lines[0];
  if (first.length <= 80 && first === first.toUpperCase() && /[A-ZÀ-Ú]/.test(first)) return `<h2 style="text-align:center">${esc(first)}</h2>` + (lines.length > 1 ? `<p style="text-align:center">${lines.slice(1).map(esc).join('<br>')}</p>` : '');
  if (/^\d+[.)]\s/.test(first) && first.length <= 80 && lines.length > 1) return `<h3>${esc(first)}</h3><p>${lines.slice(1).map(esc).join('<br>')}</p>`;
  return `<p>${lines.map(esc).join('<br>')}</p>`;
 }).join('');
}

async function fromWord(file: File) {
 const mammoth = (await import('mammoth')).default;
 const result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() }, { convertImage: mammoth.images.imgElement(() => Promise.resolve({ src: '' })) });
 return result.value.replace(/<img[^>]*>/g, '');
}

async function fromPdf(file: File) {
 const pdfjs = await import('pdfjs-dist');
 pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
 const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
 let text = '';
 for (let n = 1; n <= pdf.numPages; n++) {
  const page = await pdf.getPage(n); const content = await page.getTextContent(); let lastY: number | null = null;
  for (const item of content.items as { str: string; hasEOL?: boolean; transform: number[]; height: number }[]) {
   const y = item.transform[5];
   if (lastY !== null && Math.abs(lastY - y) > item.height * 1.8) text += '\n';
   text += item.str + (item.hasEOL ? '\n' : ''); lastY = y;
  }
  text += '\n\n';
 }
 if (text.trim().length < 20) throw new Error('Este PDF não tem texto selecionável (parece ser uma imagem escaneada). Use o arquivo Word ou digite o texto.');
 return textToHtml(text.replace(/[ \t]+\n/g, '\n'));
}

export async function importDocument(file: File) {
 if (file.size > MAX) throw new Error('O arquivo passa de 15 MB.');
 const name = file.name.toLowerCase();
 if (name.endsWith('.docx')) return fromWord(file);
 if (name.endsWith('.pdf')) return fromPdf(file);
 if (name.endsWith('.txt')) return textToHtml(await file.text());
 if (name.endsWith('.doc')) throw new Error('Arquivos .doc antigos não são aceitos. No Word, use "Salvar como" e escolha .docx.');
 throw new Error('Use um arquivo Word (.docx), PDF ou texto (.txt).');
}
