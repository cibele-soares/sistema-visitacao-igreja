import { Check, type Icon } from '@/componentes/icones';

interface Props {
  rotulo: string;
  descricao?: string;
  icone?: Icon;
  selecionado: boolean;
  onClick: () => void;
}

export function BotaoEscolha({ rotulo, descricao, icone: Icone, selecionado, onClick }: Props) {
  return (
    <button
      type="button"
      aria-pressed={selecionado}
      onClick={onClick}
      className={`flex min-h-escolha w-full items-center gap-4 rounded-cartao border-2 px-4 py-3 text-left ${
        selecionado ? 'border-primaria bg-primaria text-sobre-primaria' : 'border-borda bg-cartao'
      }`}
    >
      {Icone && <Icone className={`h-7 w-7 shrink-0 ${selecionado ? 'text-destaque' : 'text-primaria'}`} aria-hidden="true" />}
      <span className="flex-1">
        <span className="block text-titulo">{rotulo}</span>
        {descricao && <span className={`block text-apoio ${selecionado ? 'text-sobre-primaria' : 'text-secundario'}`}>{descricao}</span>}
      </span>
      {selecionado ? (
        <Check className="h-7 w-7 shrink-0 text-destaque" aria-hidden="true" />
      ) : (
        <span className="h-7 w-7 shrink-0 rounded-botao border-2 border-borda" aria-hidden="true" />
      )}
    </button>
  );
}
