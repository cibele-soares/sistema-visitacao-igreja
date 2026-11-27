import { useNavigate } from 'react-router-dom';
import { ArrowLeft, TextAa } from '@/componentes/icones';
import { useLetra } from '@/util/letra';

export interface PropsCabecalho {
  titulo: string;
  voltarPara?: string;
  aoVoltar?: () => void;
  largo?: boolean;
}

// Celular: linha de cima com Voltar e Letra maior, título embaixo com espaço. A partir de sm: tudo numa linha.
export function Cabecalho({ titulo, voltarPara, aoVoltar, largo = false }: PropsCabecalho) {
  const navigate = useNavigate();
  const { maior, alternar } = useLetra();
  const voltar = aoVoltar ?? (voltarPara ? () => navigate(voltarPara) : undefined);

  return (
    <header className="border-b-2 border-borda bg-fundo">
      <div className={`mx-auto flex w-full flex-col gap-1 px-tela py-3 sm:flex-row sm:items-center sm:gap-4 ${largo ? 'max-w-6xl' : 'max-w-2xl'}`}>
        <div className="flex items-center justify-between gap-2 sm:contents">
          {voltar ? (
            <button type="button" onClick={voltar} className="-ml-2 flex min-h-toque items-center gap-1 rounded-botao px-2 text-corpo font-bold text-primaria">
              <ArrowLeft className="h-6 w-6" aria-hidden="true" />
              Voltar
            </button>
          ) : (
            <span aria-hidden="true" />
          )}
          <button
            type="button"
            onClick={alternar}
            aria-pressed={maior}
            className={`-mr-2 flex min-h-toque items-center gap-1 rounded-botao border-2 px-3 text-apoio font-bold sm:order-last ${
              maior ? 'border-primaria bg-primaria text-sobre-primaria' : 'border-transparent text-primaria'
            }`}
          >
            <TextAa className="h-6 w-6" aria-hidden="true" />
            Letra maior
          </button>
        </div>
        <h1 className="text-secao sm:flex-1">{titulo}</h1>
      </div>
    </header>
  );
}
