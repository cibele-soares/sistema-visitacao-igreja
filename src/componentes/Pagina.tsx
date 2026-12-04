import type { ReactNode } from 'react';
import { Cabecalho, type PropsCabecalho } from './Cabecalho';

export function Pagina({ children, largo = false, ...cabecalho }: PropsCabecalho & { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <Cabecalho {...cabecalho} largo={largo} />
      <main className={`mx-auto flex w-full flex-1 flex-col gap-6 px-tela py-6 md:py-8 ${largo ? 'max-w-6xl' : 'max-w-2xl'}`}>{children}</main>
    </div>
  );
}
