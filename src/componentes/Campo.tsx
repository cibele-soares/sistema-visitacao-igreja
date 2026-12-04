import { Warning } from '@/componentes/icones';
import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

interface Base {
  id: string;
  rotulo: string;
  exemplo?: string;
  erro?: string;
}

function descritores(id: string, exemplo?: string, erro?: string) {
  return [exemplo ? `${id}-exemplo` : null, erro ? `${id}-erro` : null].filter(Boolean).join(' ') || undefined;
}

function Rodape({ id, exemplo, erro }: Base) {
  return (
    <>
      {exemplo && <p id={`${id}-exemplo`} className="text-apoio text-secundario">{exemplo}</p>}
      {erro && (
        <p id={`${id}-erro`} role="alert" className="flex items-start gap-2 text-corpo font-bold text-perigo">
          <Warning className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
          {erro}
        </p>
      )}
    </>
  );
}

const classeCampo = 'w-full rounded-botao border-2 bg-cartao px-4 text-corpo text-texto';

export function Campo({ id, rotulo, exemplo, erro, className = '', ...rest }: Base & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-titulo">{rotulo}</label>
      <input
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descritores(id, exemplo, erro)}
        className={`min-h-toque ${classeCampo} ${erro ? 'border-perigo' : 'border-borda'} ${className}`}
        {...rest}
      />
      <Rodape id={id} rotulo={rotulo} exemplo={exemplo} erro={erro} />
    </div>
  );
}

export function CampoTexto({ id, rotulo, exemplo, erro, className = '', ...rest }: Base & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-titulo">{rotulo}</label>
      <textarea
        id={id}
        rows={4}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descritores(id, exemplo, erro)}
        className={`py-3 ${classeCampo} ${erro ? 'border-perigo' : 'border-borda'} ${className}`}
        {...rest}
      />
      <Rodape id={id} rotulo={rotulo} exemplo={exemplo} erro={erro} />
    </div>
  );
}

export function CampoSelecao({ id, rotulo, exemplo, erro, className = '', children, ...rest }: Base & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-titulo">{rotulo}</label>
      <select
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descritores(id, exemplo, erro)}
        className={`min-h-toque ${classeCampo} ${erro ? 'border-perigo' : 'border-borda'} ${className}`}
        {...rest}
      >
        {children}
      </select>
      <Rodape id={id} rotulo={rotulo} exemplo={exemplo} erro={erro} />
    </div>
  );
}

export function CaixaMarcar({ rotulo, marcado, aoMudar, desabilitado }: { rotulo: string; marcado: boolean; aoMudar: () => void; desabilitado?: boolean }) {
  return (
    <label className="flex min-h-toque cursor-pointer items-center gap-3 rounded-botao border-2 border-borda bg-cartao px-4 text-corpo">
      <input type="checkbox" checked={marcado} onChange={aoMudar} disabled={desabilitado} className="h-6 w-6 shrink-0 accent-primaria" />
      {rotulo}
    </label>
  );
}
