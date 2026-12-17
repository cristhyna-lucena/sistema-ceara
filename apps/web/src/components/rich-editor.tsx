'use client';
import { useEditor, EditorContent, useEditorState, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import { TableKit } from '@tiptap/extension-table';
import { useRef, useState } from 'react';
import { importDocument } from '../lib/import-document';
import { useDialog } from './dialog';

type Props = { value: string; onChange: (html: string) => void; disabled?: boolean; label: string; placeholder?: string };

/** Editor de texto completo, no estilo de um processador de texto, com importação de Word e PDF. */
export function RichEditor({ value, onChange, disabled, label, placeholder }: Props) {
 const [importing, setImporting] = useState(false); const [notice, setNotice] = useState(''); const file = useRef<HTMLInputElement>(null); const dialog = useDialog();
 const editor = useEditor({
  immediatelyRender: false,
  editable: !disabled,
  extensions: [
   StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false, autolink: true, protocols: ['http', 'https', 'mailto', 'tel'] } }),
   TextAlign.configure({ types: ['heading', 'paragraph'] }),
   Placeholder.configure({ placeholder: placeholder || 'Escreva aqui.' }),
   TableKit.configure({ table: { resizable: false } }),
  ],
  content: value,
  editorProps: { attributes: { class: 'rich-content paper-text', 'aria-label': label, role: 'textbox', 'aria-multiline': 'true' } },
  onUpdate: ({ editor }) => onChange(editor.isEmpty ? '' : editor.getHTML()),
 });
 async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
  const chosen = event.target.files?.[0]; event.target.value = ''; if (!chosen || !editor) return;
  if (!editor.isEmpty && !(await dialog.confirm({ title: 'Substituir o texto atual?', message: <>O conteúdo de <strong title={chosen.name}>{shortName(chosen.name)}</strong> vai ocupar o lugar do texto que está no editor. Esta ação pode ser desfeita com o botão Desfazer.</>, confirmLabel: 'Substituir texto', cancelLabel: 'Manter o texto atual', tone: 'warning' }))) return;
  setImporting(true); setNotice('');
  try { const html = await importDocument(chosen); editor.commands.setContent(html, { emitUpdate: true }); setNotice(`Arquivo "${shortName(chosen.name)}" importado. Confira a formatação antes de publicar.`); }
  catch (e: any) { setNotice(e.message || 'Não foi possível ler o arquivo.'); }
  finally { setImporting(false); }
 }
 return <div className="rich-editor">
  {editor && <Toolbar editor={editor} disabled={disabled || importing} onImport={() => file.current?.click()} importing={importing}/>}
  <input ref={file} type="file" hidden accept=".docx,.pdf,.txt,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf,text/plain" onChange={onFile}/>
  {notice && <p className="rich-notice" role="status">{notice}</p>}
  <EditorContent editor={editor}/>
 </div>;
}

/** Nomes de arquivo muito longos: mostra o começo e o fim, com reticências no meio. */
function shortName(name: string) { return name.length <= 48 ? name : name.slice(0, 30) + '…' + name.slice(-14); }

function Btn({ label, active, disabled, onClick, children }: { label: string; active?: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
 return <button type="button" className="tb-btn" aria-label={label} title={label} aria-pressed={active === undefined ? undefined : active} disabled={disabled} onMouseDown={e => e.preventDefault()} onClick={onClick}>{children}</button>;
}
const I = ({ d }: { d: string }) => <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>;

function Toolbar({ editor, disabled, onImport, importing }: { editor: Editor; disabled?: boolean; onImport: () => void; importing: boolean }) {
 const dialog = useDialog();
 const s = useEditorState({ editor, selector: ({ editor: e }) => ({
  bold: e.isActive('bold'), italic: e.isActive('italic'), underline: e.isActive('underline'), strike: e.isActive('strike'),
  bullet: e.isActive('bulletList'), ordered: e.isActive('orderedList'), quote: e.isActive('blockquote'), link: e.isActive('link'), table: e.isActive('table'),
  block: e.isActive('heading', { level: 1 }) ? 'h1' : e.isActive('heading', { level: 2 }) ? 'h2' : e.isActive('heading', { level: 3 }) ? 'h3' : 'p',
  align: (['center', 'right', 'justify'] as const).find(a => e.isActive({ textAlign: a })) || 'left',
  undo: e.can().undo(), redo: e.can().redo(),
 }) });
 const c = () => editor.chain().focus();
 function setBlock(v: string) { if (v === 'p') c().setParagraph().run(); else c().toggleHeading({ level: Number(v[1]) as 1 | 2 | 3 }).run(); }
 async function link() { const { from, to } = editor.state.selection; const sel = () => editor.chain().focus().setTextSelection({ from, to }); const had = editor.isActive('link'); const current = editor.getAttributes('link').href || ''; const url = await dialog.prompt({ title: had ? 'Editar link' : 'Inserir link', message: 'O texto selecionado vai abrir este endereço em uma nova aba.', label: 'Endereço', type: 'url', defaultValue: current, placeholder: 'https://www.ibiapina.ce.gov.br', confirmLabel: had ? 'Salvar link' : 'Inserir link', secondaryLabel: had ? 'Remover link' : undefined }); if (url === null) { editor.commands.focus(); return; } const v = url.trim(); if (!v) { sel().extendMarkRange('link').unsetLink().run(); return; } const href = /^(https?:|mailto:|tel:)/i.test(v) ? v : 'https://' + v; sel().extendMarkRange('link').setLink({ href }).run(); }
 return <div className="rich-toolbar" role="toolbar" aria-label="Formatação do texto">
  <div className="tb-group"><Btn label="Desfazer" disabled={disabled || !s.undo} onClick={() => c().undo().run()}><I d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></Btn><Btn label="Refazer" disabled={disabled || !s.redo} onClick={() => c().redo().run()}><I d="m15 14 5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></Btn></div>
  <div className="tb-group"><select aria-label="Estilo do parágrafo" className="tb-select" value={s.block} disabled={disabled} onChange={e => setBlock(e.target.value)}><option value="p">Texto normal</option><option value="h1">Título</option><option value="h2">Subtítulo</option><option value="h3">Seção</option></select></div>
  <div className="tb-group">
   <Btn label="Negrito" active={s.bold} disabled={disabled} onClick={() => c().toggleBold().run()}><b>N</b></Btn>
   <Btn label="Itálico" active={s.italic} disabled={disabled} onClick={() => c().toggleItalic().run()}><i style={{ fontFamily: 'Georgia,serif' }}>I</i></Btn>
   <Btn label="Sublinhado" active={s.underline} disabled={disabled} onClick={() => c().toggleUnderline().run()}><u>S</u></Btn>
   <Btn label="Tachado" active={s.strike} disabled={disabled} onClick={() => c().toggleStrike().run()}><s>T</s></Btn>
  </div>
  <div className="tb-group">
   {(['left', 'center', 'right', 'justify'] as const).map(a => <Btn key={a} label={{ left: 'Alinhar à esquerda', center: 'Centralizar', right: 'Alinhar à direita', justify: 'Justificar' }[a]} active={s.align === a} disabled={disabled} onClick={() => c().setTextAlign(a).run()}><I d={{ left: 'M4 6h16M4 10h10M4 14h16M4 18h10', center: 'M4 6h16M7 10h10M4 14h16M7 18h10', right: 'M4 6h16M10 10h10M4 14h16M10 18h10', justify: 'M4 6h16M4 10h16M4 14h16M4 18h16' }[a]}/></Btn>)}
  </div>
  <div className="tb-group">
   <Btn label="Lista com marcadores" active={s.bullet} disabled={disabled} onClick={() => c().toggleBulletList().run()}><I d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/></Btn>
   <Btn label="Lista numerada" active={s.ordered} disabled={disabled} onClick={() => c().toggleOrderedList().run()}><I d="M10 6h10M10 12h10M10 18h10M4 5h1v4M4 9h2M4 15h2l-2 3h2"/></Btn>
   <Btn label="Citação" active={s.quote} disabled={disabled} onClick={() => c().toggleBlockquote().run()}><I d="M7 7h4v6H5V9a2 2 0 0 1 2-2zM15 7h4v6h-6V9a2 2 0 0 1 2-2zM9 13l-2 4M17 13l-2 4"/></Btn>
   <Btn label="Linha divisória" disabled={disabled} onClick={() => c().setHorizontalRule().run()}><I d="M4 12h16"/></Btn>
   <Btn label="Link" active={s.link} disabled={disabled} onClick={link}><I d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></Btn>
  </div>
  <div className="tb-group">
   <Btn label="Inserir tabela" disabled={disabled} onClick={() => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><I d="M4 5h16v14H4zM4 10h16M4 15h16M10 5v14M15 5v14"/></Btn>
   {s.table && <><Btn label="Adicionar linha" disabled={disabled} onClick={() => c().addRowAfter().run()}>+ linha</Btn><Btn label="Adicionar coluna" disabled={disabled} onClick={() => c().addColumnAfter().run()}>+ coluna</Btn><Btn label="Excluir linha" disabled={disabled} onClick={() => c().deleteRow().run()}>− linha</Btn><Btn label="Excluir coluna" disabled={disabled} onClick={() => c().deleteColumn().run()}>− coluna</Btn><Btn label="Excluir tabela" disabled={disabled} onClick={() => c().deleteTable().run()}>Excluir tabela</Btn></>}
   <Btn label="Limpar formatação" disabled={disabled} onClick={() => c().unsetAllMarks().clearNodes().run()}><I d="M4 7V5h12v2M10 5l-3 14M5 19h6M15 14l5 5M20 14l-5 5"/></Btn>
  </div>
  <div className="tb-group tb-end"><button type="button" className="tb-import" disabled={disabled} onClick={onImport}><I d="M12 3v12M7 10l5 5 5-5M5 21h14"/>{importing ? 'Importando…' : 'Importar Word ou PDF'}</button></div>
 </div>;
}
