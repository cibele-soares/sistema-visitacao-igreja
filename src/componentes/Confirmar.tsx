import { useState, type ReactNode } from 'react';
import { Check, X, type Icon } from '@/componentes/icones';
import { BotaoPrincipal } from './BotaoPrincipal';
import { Gaveta } from './Gaveta';

export interface PedidoConfirmacao {
  titulo: string; // em pergunta: "Remover a visita de Dona Maria?"
  texto: string; // uma frase do que acontece
  rotuloAcao: string; // com verbo: "Remover visita"
  icone?: Icon;
  aoConfirmar: () => void;
}

// Confirmação do app no lugar do window.confirm: pergunta, uma frase, a ação e Cancelar.
export function Confirmar({ aberto, titulo, texto, rotuloAcao, icone = Check, aoConfirmar, aoFechar }: PedidoConfirmacao & { aberto: boolean; aoFechar: () => void }) {
  return (
    <Gaveta titulo={titulo} aberta={aberto} aoMudar={(a) => { if (!a) aoFechar(); }}>
      <div className="flex flex-col gap-4">
        <p className="text-corpo">{texto}</p>
        <BotaoPrincipal icone={icone} onClick={() => { aoFechar(); aoConfirmar(); }}>{rotuloAcao}</BotaoPrincipal>
        <BotaoPrincipal variante="secundario" icone={X} onClick={aoFechar}>Cancelar</BotaoPrincipal>
      </div>
    </Gaveta>
  );
}

// Um Confirmar por tela: `pedir` abre com o texto da vez; `elemento` vai uma vez no JSX.
// Guarda o último pedido para o texto não sumir enquanto a gaveta fecha.
export function useConfirmar(): { pedir: (pedido: PedidoConfirmacao) => void; elemento: ReactNode } {
  const [pedido, setPedido] = useState<PedidoConfirmacao | null>(null);
  const [aberto, setAberto] = useState(false);
  return {
    pedir: (p) => { setPedido(p); setAberto(true); },
    elemento: pedido && <Confirmar {...pedido} aberto={aberto} aoFechar={() => setAberto(false)} />,
  };
}
