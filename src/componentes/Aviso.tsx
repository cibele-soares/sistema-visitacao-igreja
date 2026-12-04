import { type Icon } from '@/componentes/icones';
import type { ReactNode } from 'react';
import { coresEtiqueta, type TipoEtiqueta } from './Etiqueta';

interface Props {
  tipo: TipoEtiqueta;
  icone: Icon;
  children: ReactNode;
}

export function Aviso({ tipo, icone: Icone, children }: Props) {
  return (
    <div className={`flex items-start gap-3 rounded-cartao border-2 p-4 text-corpo ${coresEtiqueta[tipo]}`}>
      <Icone className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
      <div className="flex-1">{children}</div>
    </div>
  );
}
