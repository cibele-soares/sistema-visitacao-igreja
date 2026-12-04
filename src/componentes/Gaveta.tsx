import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Drawer } from 'vaul';
import { X } from '@/componentes/icones';

// Gaveta inferior. Usa o vaul, a mesma base do FamilyDrawer da Cult UI, sem a troca de vistas (não precisamos).
// O Radix por baixo prende o foco, fecha com Esc e devolve o foco ao gatilho.
// Sem gatilho (o Confirmar abre por estado), guardamos quem tinha o foco ao abrir e devolvemos ao fechar.
// Se a origem sumiu (ex.: o botão Remover do item removido), o foco vai para o título da página.
function voltarFoco(origem: HTMLElement | null) {
  if (origem?.isConnected) return origem.focus();
  const titulo = document.querySelector<HTMLElement>('main h1, h1');
  if (!titulo) return;
  if (!titulo.hasAttribute('tabindex')) titulo.tabIndex = -1;
  titulo.focus();
}

export function Gaveta({ titulo, gatilho, aberta, aoMudar, children }: {
  titulo: string;
  gatilho?: ReactNode;
  aberta: boolean;
  aoMudar: (aberta: boolean) => void;
  children: ReactNode;
}) {
  const semGatilho = !gatilho;
  const origem = useRef<HTMLElement | null>(null);
  // Layout effect: roda antes do efeito do Radix que move o foco para dentro da gaveta.
  useLayoutEffect(() => {
    if (aberta && semGatilho) origem.current = document.activeElement as HTMLElement | null;
  }, [aberta, semGatilho]);

  return (
    <Drawer.Root open={aberta} onOpenChange={aoMudar}>
      {gatilho && <Drawer.Trigger asChild>{gatilho}</Drawer.Trigger>}
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-[rgb(19_42_48/0.45)]" />
        <Drawer.Content
          onCloseAutoFocus={semGatilho ? (evento) => { evento.preventDefault(); voltarFoco(origem.current); } : undefined}
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85vh] flex-col rounded-t-cartao border-t-2 border-borda bg-cartao px-tela pb-6 pt-3 outline-none"
        >
          <div className="mx-auto mb-3 h-1.5 w-12 rounded-botao bg-borda" aria-hidden="true" />
          <div className="flex items-center justify-between gap-3">
            <Drawer.Title className="text-secao">{titulo}</Drawer.Title>
            <Drawer.Close asChild>
              <button type="button" className="flex min-h-toque shrink-0 items-center gap-2 rounded-botao border-2 border-primaria bg-cartao px-3 text-corpo font-bold text-primaria">
                <X className="h-6 w-6" aria-hidden="true" />Fechar
              </button>
            </Drawer.Close>
          </div>
          <Drawer.Description className="sr-only">Toque em Fechar, fora da gaveta ou aperte Esc.</Drawer.Description>
          <div className="mt-4 overflow-y-auto">{children}</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
