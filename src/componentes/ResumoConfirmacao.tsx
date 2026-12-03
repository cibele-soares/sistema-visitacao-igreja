import { useRef, useState } from 'react';
import { Aviso } from '@/componentes/Aviso';
import { ArrowLeft, Check, Warning } from '@/componentes/icones';
import { BotaoPrincipal } from './BotaoPrincipal';

interface Props {
  itens: { rotulo: string; valor: string }[];
  rotuloConfirmar: string;
  aoConfirmar: () => void | Promise<void>;
  aoVoltar: () => void;
  erro?: string;
  rotuloEnviando?: string;
}

export function ResumoConfirmacao({ itens, rotuloConfirmar, aoConfirmar, aoVoltar, erro, rotuloEnviando = 'Enviando…' }: Props) {
  const [enviando, setEnviando] = useState(false);
  // Ref além do state: dois toques antes da re-renderização não podem enviar duas vezes.
  const emAndamento = useRef(false);

  const confirmar = async () => {
    if (emAndamento.current) return;
    emAndamento.current = true;
    setEnviando(true);
    try {
      await aoConfirmar();
    } finally {
      emAndamento.current = false;
      setEnviando(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <dl className="flex flex-col gap-4 rounded-cartao border-2 border-borda bg-cartao p-4">
        {itens.map(({ rotulo, valor }) => (
          <div key={rotulo} className="flex flex-col gap-1">
            <dt className="text-apoio font-bold text-secundario">{rotulo}</dt>
            <dd className="m-0 text-corpo">{valor || 'Não informado'}</dd>
          </div>
        ))}
      </dl>
      {erro && <Aviso tipo="perigo" icone={Warning}><p role="alert">{erro}</p></Aviso>}
      <BotaoPrincipal variante="destaque" icone={Check} onClick={confirmar} disabled={enviando} aria-busy={enviando || undefined}>
        {enviando ? rotuloEnviando : rotuloConfirmar}
      </BotaoPrincipal>
      <BotaoPrincipal variante="secundario" icone={ArrowLeft} onClick={aoVoltar} disabled={enviando}>Voltar e mudar</BotaoPrincipal>
    </div>
  );
}
