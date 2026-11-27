import { useState } from 'react';
import { Portas } from '@/componentes/Portas';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { Etiqueta, EtiquetaStatus } from '@/componentes/Etiqueta';
import { ArrowCounterClockwise, Check, Clock, Info, MapPin } from '@/componentes/icones';

// Trecho real do sistema: o cartão da área do voluntário com uma visita de exemplo, sem salvar nada.
export function DemoRegistro() {
  const [feita, setFeita] = useState(false);

  return (
    <article aria-label="Cartão de visita, como o voluntário vê" className="overflow-hidden rounded-cartao border-2 border-borda bg-fundo">
      <div className="flex flex-col gap-3 p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-apoio font-bold text-secundario">Sua próxima visita</p>
            <p className="text-titulo">Família de exemplo</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Etiqueta tipo="info" icone={Info}>Exemplo</Etiqueta>
            <EtiquetaStatus status={feita ? 'feita' : 'falta'} />
          </div>
        </div>
        <ul className="flex flex-col gap-1 text-corpo text-secundario">
          <li className="flex items-center gap-2"><Clock className="h-5 w-5 shrink-0 text-primaria" aria-hidden="true" />Sábado às 9h</li>
          <li className="flex items-center gap-2"><MapPin className="h-5 w-5 shrink-0 text-primaria" aria-hidden="true" />Rua das Flores, 120 · Jardim Brasil</li>
        </ul>
        {feita ? (
          <BotaoPrincipal variante="secundario" icone={ArrowCounterClockwise} onClick={() => setFeita(false)}>Recomeçar exemplo</BotaoPrincipal>
        ) : (
          <BotaoPrincipal variante="destaque" icone={Check} onClick={() => setFeita(true)}>Registrar visita</BotaoPrincipal>
        )}
      </div>
      <div className="flex flex-col gap-2 bg-primaria px-5 pb-0 pt-4 text-sobre-primaria">
        <p role="status" aria-live="polite" className="text-corpo font-bold">
          {feita ? 'Porta aberta. Obrigado pela visita.' : 'Cada visita registrada acende uma porta.'}
        </p>
        <Portas abertas={feita ? 4 : 3} className="mx-auto block h-24 w-auto max-w-full" />
      </div>
    </article>
  );
}
