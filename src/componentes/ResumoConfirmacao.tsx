import { ArrowLeft, Check } from '@/componentes/icones';
import { BotaoPrincipal } from './BotaoPrincipal';

interface Props {
  itens: { rotulo: string; valor: string }[];
  rotuloConfirmar: string;
  aoConfirmar: () => void;
  aoVoltar: () => void;
}

export function ResumoConfirmacao({ itens, rotuloConfirmar, aoConfirmar, aoVoltar }: Props) {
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
      <BotaoPrincipal variante="destaque" icone={Check} onClick={aoConfirmar}>{rotuloConfirmar}</BotaoPrincipal>
      <BotaoPrincipal variante="secundario" icone={ArrowLeft} onClick={aoVoltar}>Voltar e mudar</BotaoPrincipal>
    </div>
  );
}
