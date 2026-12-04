import { ArrowRight, Warning } from '@/componentes/icones';
import { useEffect, useRef, type ReactNode } from 'react';
import { Aviso } from '@/componentes/Aviso';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { Pagina } from '@/componentes/Pagina';
import { Passos } from '@/componentes/Passos';
import { TransitionPanel } from '@/componentes/movimento/TransitionPanel';

interface Props {
  titulo: string;
  pergunta: string;
  dica?: string; // "Escolha uma" ou "Pode marcar mais de um"
  passo: number;
  total?: number;
  voltarPara: string;
  aoVoltar?: () => void;
  aoContinuar?: () => void;
  rotuloContinuar?: string;
  erro?: string;
  children: ReactNode;
  extra?: ReactNode;
}

// Fica dentro do painel da etapa: só monta quando a etapa nova entra (o TransitionPanel espera a antiga sair).
// Passo de escolha (botões) não ganha foco: o teclado do celular cobriria as opções.
function FocoNoPrimeiroCampo() {
  const marca = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const primeiro = marca.current?.parentElement?.querySelector<HTMLElement>('input, textarea, select, button[aria-pressed]');
    if (primeiro && primeiro.tagName !== 'BUTTON') primeiro.focus();
  }, []);
  return <span ref={marca} hidden />;
}

export function PassoFluxo({ titulo, pergunta, dica, passo, total, voltarPara, aoVoltar, aoContinuar, rotuloContinuar = 'Continuar', erro, children, extra }: Props) {
  return (
    <Pagina titulo={titulo} voltarPara={passo === 1 ? voltarPara : undefined} aoVoltar={passo > 1 ? aoVoltar : undefined}>
      {/* Formulário: o "Ir" do teclado do celular avança o passo. */}
      <form noValidate onSubmit={(evento) => { evento.preventDefault(); aoContinuar?.(); }} className="flex flex-col gap-6">
        <Passos atual={passo} total={total} />
        <TransitionPanel chave={passo}>
          <FocoNoPrimeiroCampo />
          <h2 className="text-secao">{pergunta}</h2>
          {dica && <p className="text-corpo text-secundario">{dica}</p>}
          {children}
          {erro && (
            <Aviso tipo="perigo" icone={Warning}>
              <span role="alert" className="font-bold">{erro}</span>
            </Aviso>
          )}
        </TransitionPanel>
        {aoContinuar && (
          <BotaoPrincipal type="submit" icone={ArrowRight}>{rotuloContinuar}</BotaoPrincipal>
        )}
        {extra}
      </form>
    </Pagina>
  );
}
