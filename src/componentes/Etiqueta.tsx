import { CheckCircle, Clock, XCircle, type Icon } from '@/componentes/icones';
import type { ReactNode } from 'react';
import type { StatusVisita } from '@/dados/tipos';

export type TipoEtiqueta = 'sucesso' | 'alerta' | 'perigo' | 'info';

export const coresEtiqueta: Record<TipoEtiqueta, string> = {
  sucesso: 'border-sucesso bg-sucesso-fundo text-sucesso',
  alerta: 'border-alerta bg-alerta-fundo text-alerta',
  perigo: 'border-perigo bg-perigo-fundo text-perigo',
  info: 'border-info bg-info-fundo text-info',
};

interface Props {
  tipo: TipoEtiqueta;
  icone: Icon;
  children: ReactNode;
}

export function Etiqueta({ tipo, icone: Icone, children }: Props) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-botao border-2 px-3 py-1 text-apoio font-bold ${coresEtiqueta[tipo]}`}>
      <Icone className="h-5 w-5 shrink-0" aria-hidden="true" />
      {children}
    </span>
  );
}

const status: Record<StatusVisita, { tipo: TipoEtiqueta; icone: Icon; texto: string }> = {
  falta: { tipo: 'alerta', icone: Clock, texto: 'Falta' },
  feita: { tipo: 'sucesso', icone: CheckCircle, texto: 'Feita' },
  nao_feita: { tipo: 'perigo', icone: XCircle, texto: 'Não feita' },
};

export function EtiquetaStatus({ status: valor }: { status: StatusVisita }) {
  const { tipo, icone, texto } = status[valor];
  return <Etiqueta tipo={tipo} icone={icone}>{texto}</Etiqueta>;
}
