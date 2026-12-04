import { useState, type ReactNode } from 'react';
import { CaretDown } from '@/componentes/icones';
import { Esqueleto, useCarregando } from './Esqueleto';

export interface Coluna<T> {
  titulo: string;
  celula: (item: T) => ReactNode;
  semRotulo?: boolean;
  // No celular fica guardada em "Ver mais"; na tabela (md+) aparece sempre.
  secundaria?: boolean;
}

interface Props<T> {
  legenda: string;
  colunas: Coluna<T>[];
  linhas: T[];
  chave: (item: T) => string;
  vazio?: string;
}

function Linha<T>({ item, colunas }: { item: T; colunas: Coluna<T>[] }) {
  const [aberta, setAberta] = useState(false);
  const temSecundaria = colunas.some((c) => c.secundaria);
  return (
    // relative: um link da linha pode cobrir o cartão inteiro (after:absolute after:inset-0).
    <tr className="relative flex flex-col gap-2 rounded-cartao border-2 border-borda bg-cartao p-4 md:table-row md:rounded-none md:border-0 md:bg-transparent md:p-0">
      {colunas.map((c, i) => (
        <td
          key={c.titulo}
          className={`text-corpo md:table-cell md:border-b md:border-superficie md:px-3 md:py-3 md:align-top ${i === 0 ? 'font-bold' : ''} ${c.secundaria && !aberta ? 'hidden' : ''}`}
        >
          {i > 0 && !c.semRotulo && <span className="text-apoio text-secundario md:hidden">{c.titulo}: </span>}
          {c.celula(item)}
        </td>
      ))}
      {temSecundaria && (
        <td className="md:hidden">
          <button type="button" aria-expanded={aberta} onClick={() => setAberta((a) => !a)} className="relative z-10 flex min-h-toque items-center gap-2 font-bold text-primaria underline underline-offset-4">
            <CaretDown className={`h-5 w-5 shrink-0 ${aberta ? 'rotate-180' : ''}`} aria-hidden="true" />
            {aberta ? 'Ver menos' : 'Ver mais'}
          </button>
        </td>
      )}
    </tr>
  );
}

// Mobile: cada linha vira um cartão com rótulos. A partir de md: tabela normal.
export function Tabela<T>({ legenda, colunas, linhas, chave, vazio = 'Nada por aqui ainda.' }: Props<T>) {
  const carregando = useCarregando();
  if (carregando) return <Esqueleto rotulo={`Carregando ${legenda.toLowerCase()}`} />;
  if (linhas.length === 0) return <p className="text-corpo text-secundario">{vazio}</p>;
  return (
    <div className="md:rounded-cartao md:border-2 md:border-borda md:bg-cartao md:px-2">
      <table className="w-full border-separate border-spacing-y-3 md:border-collapse md:border-spacing-0">
        <caption className="sr-only">{legenda}</caption>
        <thead className="hidden md:table-header-group">
          <tr>
            {colunas.map((c) => (
              <th key={c.titulo} scope="col" className="border-b-2 border-borda px-3 py-3 text-left text-apoio font-bold text-secundario">
                {c.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((item) => <Linha key={chave(item)} item={item} colunas={colunas} />)}
        </tbody>
      </table>
    </div>
  );
}
