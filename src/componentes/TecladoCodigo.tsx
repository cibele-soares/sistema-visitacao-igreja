import { Backspace } from '@/componentes/icones';

interface Props {
  tamanho?: number;
  valor: string;
  aoMudar: (valor: string) => void;
}

const tecla = 'flex h-16 items-center justify-center rounded-botao border-2 border-borda';

export function TecladoCodigo({ tamanho = 6, valor, aoMudar }: Props) {
  const digitar = (d: string) => {
    if (valor.length < tamanho) aoMudar(valor + d);
  };

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
      <div className="flex justify-center gap-2" aria-hidden="true">
        {Array.from({ length: tamanho }, (_, i) => (
          <span key={i} className="flex h-14 w-11 items-center justify-center rounded-botao border-2 border-borda bg-cartao text-secao">
            {valor[i] ?? ''}
          </span>
        ))}
      </div>
      <p className="text-center text-apoio text-secundario" aria-live="polite">
        {valor.length} de {tamanho} números digitados
      </p>
      <div className="grid grid-cols-3 gap-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} type="button" onClick={() => digitar(d)} className={`${tecla} bg-cartao text-secao`}>
            {d}
          </button>
        ))}
        <button type="button" onClick={() => aoMudar(valor.slice(0, -1))} className={`${tecla} flex-col gap-0.5 bg-superficie text-corpo font-bold`}>
          <Backspace className="h-6 w-6" aria-hidden="true" />
          Apagar
        </button>
        <button type="button" onClick={() => digitar('0')} className={`${tecla} bg-cartao text-secao`}>
          0
        </button>
        <button type="button" onClick={() => aoMudar('')} className={`${tecla} bg-superficie text-corpo font-bold`}>
          Limpar
        </button>
      </div>
    </div>
  );
}
