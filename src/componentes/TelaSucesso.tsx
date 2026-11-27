import { CheckCircle, House, type Icon } from '@/componentes/icones';
import type { ReactNode } from 'react';
import { BotaoPrincipal } from './BotaoPrincipal';

interface Props {
  titulo: string;
  texto: string;
  agora?: string; // o que acontece agora: "Vamos ligar para (19) ..."
  rotuloBotao: string;
  para: string;
  icone?: Icon;
  segundo?: { rotulo: string; icone?: Icon; para?: string; aoClicar?: () => void };
  ilustracao?: ReactNode;
}

export function TelaSucesso({ titulo, texto, agora, rotuloBotao, para, icone = House, segundo, ilustracao }: Props) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6 px-tela py-10 text-center">
      <div role="status" aria-live="polite" className="flex w-full flex-col items-center gap-6">
        {ilustracao ?? <CheckCircle className="h-24 w-24 text-sucesso" aria-hidden="true" />}
        <h1 className="text-tela">{titulo}</h1>
        <p className="text-corpo text-secundario">{texto}</p>
        {agora && <p className="text-corpo font-bold">{agora}</p>}
      </div>
      <div className="flex w-full flex-col gap-3">
        <BotaoPrincipal para={para} icone={icone}>{rotuloBotao}</BotaoPrincipal>
        {segundo && (
          <BotaoPrincipal variante="secundario" icone={segundo.icone} para={segundo.para} onClick={segundo.aoClicar}>{segundo.rotulo}</BotaoPrincipal>
        )}
      </div>
    </main>
  );
}
