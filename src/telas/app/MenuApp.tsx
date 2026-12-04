import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Gaveta } from '@/componentes/Gaveta';
import { AnimatedNumber } from '@/componentes/movimento/AnimatedNumber';
import { DotsThree, SignOut } from '@/componentes/icones';
import { Marca } from '@/componentes/Marca';
import type { Papeis } from '@/dados/papeis';
import { useAreaResponsavelSeHouver } from '@/dados/responsavel/AreaResponsavel';
import { esperandoRegistro, pedidosPendentes } from '@/dados/responsavel/regras';
import { useSessao } from '@/dados/sessao';
import { itemAtivo, itensDoMenu, type ItemMenu } from './menu';

const NO_CELULAR = 4;

function nomeDoPapel(p: Papeis) {
  if (p.responsavel) return 'Responsável';
  if (p.lider) return 'Líder de grupo';
  return 'Voluntário';
}

// Uma lista só: no celular é a barra de baixo (4 itens + Mais, se sobrar item); a partir de lg vira a barra lateral com tudo.
// Sair fica no fim do Perfil (com confirmação) e, no desktop, também no rodapé da barra lateral.
export function MenuApp() {
  const { papeis: p, nome, sair } = useSessao();
  const estado = useAreaResponsavelSeHouver()?.estado;
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [aberta, setAberta] = useState(false);
  const itens = itensDoMenu(p);
  const temMais = itens.length > NO_CELULAR;
  const colunas = Math.min(itens.length, NO_CELULAR) + (temMais ? 1 : 0);
  const maisAtivo = itens.slice(NO_CELULAR).some((i) => itemAtivo(i, pathname));

  const pendentes = estado ? pedidosPendentes(estado) : 0;
  // Dúvidas e registros ficam no "Mais" ou fora da vista: o ponto avisa que tem algo lá.
  const novidades = !!estado && (estado.duvidas.some((d) => !d.respondida) || esperandoRegistro(estado).length > 0);

  const sairDaConta = () => {
    void sair().finally(() => navigate(p.responsavel ? '/entrar?como=responsavel' : '/entrar', { replace: true }));
  };

  const link = (item: ItemMenu, i: number, naGaveta = false) => {
    const ativo = itemAtivo(item, pathname);
    const Icone = item.icone;
    return (
      <li key={item.para} className={!naGaveta && i >= NO_CELULAR ? 'hidden lg:block' : ''}>
        <Link
          to={item.para}
          aria-current={ativo ? 'page' : undefined}
          onClick={() => setAberta(false)}
          className={
            naGaveta
              ? `flex min-h-toque items-center gap-3 rounded-botao px-3 text-corpo font-bold ${ativo ? 'bg-primaria text-sobre-primaria' : 'text-primaria'}`
              : `flex min-h-[64px] flex-col items-center justify-center gap-1 px-1 text-[16px] font-bold leading-none lg:min-h-toque lg:flex-row lg:justify-start lg:gap-3 lg:rounded-botao lg:px-3 lg:text-corpo ${
                  ativo ? 'bg-primaria text-sobre-primaria lg:bg-acao lg:text-sobre-acao' : 'text-primaria lg:text-sobre-primaria'
                }`
          }
        >
          <Icone className="h-[26px] w-[26px] shrink-0" aria-hidden="true" />
          <span className="lg:flex-1">{item.rotulo}</span>
          {item.para === '/app/pedidos' && pendentes > 0 && (
            <span className={`rounded-botao bg-acao px-2 text-apoio text-sobre-acao ${ativo && !naGaveta ? 'lg:bg-sobre-primaria lg:text-texto' : ''}`}>
              <AnimatedNumber value={pendentes} /><span className="sr-only"> pendentes</span>
            </span>
          )}
        </Link>
      </li>
    );
  };

  return (
    <nav
      aria-label="Menu principal"
      className="sticky bottom-0 z-30 lg:top-0 order-last border-t-2 border-borda bg-cartao lg:order-none lg:flex lg:h-screen lg:w-72 lg:shrink-0 lg:flex-col lg:overflow-y-auto lg:border-t-0 lg:bg-casa lg:px-3 lg:py-5"
    >
      <div className="mb-6 hidden px-2 lg:block">
        <Marca claro />
        {nome && <p className="mt-3 text-corpo font-bold text-sobre-primaria">{nome}</p>}
        <p className="text-apoio text-sobre-primaria">{nomeDoPapel(p)}</p>
      </div>
      <ul className="grid lg:flex lg:flex-col lg:gap-1" style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` }}>
        {itens.map((item, i) => link(item, i))}
        {temMais && (
          <li className="lg:hidden">
            <Gaveta
              titulo="Mais opções"
              aberta={aberta}
              aoMudar={setAberta}
              gatilho={
                <button
                  type="button"
                  className={`relative flex min-h-[64px] w-full flex-col items-center justify-center gap-1 text-[16px] font-bold leading-none ${maisAtivo ? 'bg-primaria text-sobre-primaria' : 'text-primaria'}`}
                >
                  <DotsThree className="h-[26px] w-[26px]" aria-hidden="true" />Mais
                  {novidades && <span className="absolute right-3 top-2 h-3 w-3 rounded-botao bg-acao" aria-hidden="true" />}
                  {maisAtivo && <span className="sr-only">, a página atual está aqui</span>}
                  {novidades && <span className="sr-only">, tem novidades</span>}
                </button>
              }
            >
              <ul className="flex flex-col gap-1">
                {itens.slice(NO_CELULAR).map((item, i) => link(item, i, true))}
              </ul>
            </Gaveta>
          </li>
        )}
      </ul>
      <div className="mt-6 hidden border-t-2 border-primaria pt-4 lg:mt-auto lg:block">
        <button type="button" onClick={sairDaConta} className="flex min-h-toque w-full items-center gap-3 rounded-botao px-3 text-left text-corpo font-bold text-sobre-primaria">
          <SignOut className="h-6 w-6 shrink-0" aria-hidden="true" />Sair
        </button>
      </div>
    </nav>
  );
}
