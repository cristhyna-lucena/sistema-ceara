'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

type Base = { title: string; message?: React.ReactNode; confirmLabel?: string; cancelLabel?: string; tone?: 'default' | 'danger' | 'warning' };
type PromptOptions = Base & { label: string; defaultValue?: string; placeholder?: string; type?: 'text' | 'url'; secondaryLabel?: string };
type Request = ({ kind: 'confirm' } & Base) | ({ kind: 'prompt' } & PromptOptions);
type Api = { confirm: (o: Base) => Promise<boolean>; prompt: (o: PromptOptions) => Promise<string | null> };

const Ctx = createContext<Api | null>(null);

/** Janelas de confirmação e de pergunta no visual do sistema, no lugar das caixas padrão do navegador. */
export function useDialog() { const v = useContext(Ctx); if (!v) throw new Error('DialogProvider ausente'); return v; }

export function DialogProvider({ children }: { children: React.ReactNode }) {
 const [req, setReq] = useState<Request | null>(null); const resolver = useRef<((v: any) => void) | null>(null);
 const ref = useRef<HTMLDialogElement>(null); const input = useRef<HTMLInputElement>(null); const back = useRef<Element | null>(null);
 const open = useCallback((r: Request) => new Promise<any>(resolve => { back.current = document.activeElement; resolver.current = resolve; setReq(r); }), []);
 const api: Api = { confirm: o => open({ kind: 'confirm', ...o }), prompt: o => open({ kind: 'prompt', ...o }) };
 useEffect(() => { const d = ref.current; if (!req || !d) return; if (!d.open) d.showModal(); if (req.kind === 'prompt') setTimeout(() => input.current?.select(), 0); }, [req]);
 function finish(value: any) { const r = resolver.current; resolver.current = null; ref.current?.close(); setReq(null); (back.current as HTMLElement | null)?.focus?.(); r?.(value); }
 const tone = req?.tone || 'default';
 return <Ctx.Provider value={api}>{children}
  <dialog ref={ref} className={`app-dialog tone-${tone}`} aria-labelledby="app-dialog-title" aria-describedby={req?.message ? 'app-dialog-text' : undefined} onCancel={e => { e.preventDefault(); finish(req?.kind === 'prompt' ? null : false); }} onClick={e => { if (e.target === ref.current) finish(req?.kind === 'prompt' ? null : false); }}>
   {req && <form method="dialog" onSubmit={e => { e.preventDefault(); finish(req.kind === 'prompt' ? (input.current?.value ?? '') : true); }}>
    <div className="app-dialog-body">
     <span className="app-dialog-icon" aria-hidden="true">{tone === 'danger' ? '!' : tone === 'warning' ? '!' : 'i'}</span>
     <div>
      <h2 id="app-dialog-title">{req.title}</h2>
      {req.message && <div id="app-dialog-text" className="app-dialog-text">{req.message}</div>}
      {req.kind === 'prompt' && <label className="app-dialog-field">{req.label}<input ref={input} type="text" inputMode={req.type === 'url' ? 'url' : 'text'} autoComplete="off" spellCheck={false} defaultValue={req.defaultValue} placeholder={req.placeholder}/></label>}
     </div>
    </div>
    <div className="app-dialog-actions">
     {req.kind === 'prompt' && req.secondaryLabel && <button type="button" className="button secondary app-dialog-secondary" onClick={() => finish('')}>{req.secondaryLabel}</button>}
     <button type="button" className="button secondary" onClick={() => finish(req.kind === 'prompt' ? null : false)}>{req.cancelLabel || 'Cancelar'}</button>
     <button type="submit" className={`button${tone === 'danger' ? ' danger' : ''}`} autoFocus={req.kind === 'confirm'}>{req.confirmLabel || 'Confirmar'}</button>
    </div>
   </form>}
  </dialog>
 </Ctx.Provider>;
}
