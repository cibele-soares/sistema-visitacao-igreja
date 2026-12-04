import { Minus, Plus } from '@/componentes/icones';

interface Props {
  id: string;
  rotulo: string;
  valor: number;
  aoMudar: (valor: number) => void;
  min?: number;
}

const botao = 'flex min-h-toque w-28 items-center justify-center gap-1 rounded-botao border-2 border-primaria bg-cartao text-corpo font-bold text-primaria';

export function Contador({ id, rotulo, valor, aoMudar, min = 1 }: Props) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-titulo">{rotulo}</label>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => aoMudar(Math.max(min, valor - 1))} className={botao}>
          <Minus className="h-6 w-6" aria-hidden="true" />
          Menos
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          value={valor}
          onChange={(evento) => aoMudar(Math.max(min, Number(evento.target.value) || min))}
          className="min-h-toque w-full rounded-botao border-2 border-borda bg-cartao text-center text-secao"
        />
        <button type="button" onClick={() => aoMudar(valor + 1)} className={botao}>
          <Plus className="h-6 w-6" aria-hidden="true" />
          Mais
        </button>
      </div>
    </div>
  );
}
