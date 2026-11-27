import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, List, SignIn } from '@/componentes/icones';
import { BotaoPrincipal } from './BotaoPrincipal';
import { Gaveta } from './Gaveta';
import { Marca } from './Marca';

export const SECOES = [
  ['#como-ajudar', 'Como ajudar'],
  ['#como-funciona', 'Como funciona'],
  ['#onde', 'Onde estamos'],
  ['#duvidas', 'Dúvidas'],
] as const;

const linkSecao = 'flex min-h-toque items-center px-3 text-corpo font-bold text-primaria underline-offset-4';

// landing: <header> numa linha só. No celular, marca + "Menu"; a partir de lg, seções, Entrar e Doar por PIX na barra.
// formulario (/indicar, /ser-voluntario, /duvidas): só a marca, para ninguém sair no meio do formulário.
// pagina (/doar, /termos, /privacidade): marca + Entrar.
// Fora da landing é <nav>, para não ter dois banners com o Cabecalho.
export function TopoSite({ variante = 'landing' }: { variante?: 'landing' | 'formulario' | 'pagina' }) {
  const [aberta, setAberta] = useState(false);
  const marca = <Link to="/" className="rounded-botao py-2"><Marca /></Link>;

  if (variante !== 'landing') {
    return (
      <nav aria-label="Site" className="border-b-2 border-borda bg-cartao">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-tela py-2">
          {marca}
          {variante === 'pagina' && <Link to="/entrar" className={`${linkSecao} underline`}>Entrar</Link>}
        </div>
      </nav>
    );
  }

  return (
    <header className="sticky top-0 z-20 border-b-2 border-borda bg-fundo">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-tela py-2">
        {marca}
        <ul className="hidden items-center gap-1 lg:flex">
          {SECOES.map(([href, rotulo]) => <li key={href}><a href={href} className={`${linkSecao} hover:underline`}>{rotulo}</a></li>)}
        </ul>
        <div className="hidden items-center gap-2 lg:flex">
          <Link to="/entrar" className={`${linkSecao} underline`}>Entrar</Link>
          <BotaoPrincipal variante="destaque" icone={Heart} para="/doar" className="!w-auto !px-4">Doar por PIX</BotaoPrincipal>
        </div>
        <div className="lg:hidden">
          <Gaveta
            titulo="Menu do site"
            aberta={aberta}
            aoMudar={setAberta}
            gatilho={
              <button type="button" className="flex min-h-toque items-center gap-2 rounded-botao border-2 border-primaria px-3 text-corpo font-bold text-primaria">
                <List className="h-6 w-6" aria-hidden="true" />Menu
              </button>
            }
          >
            <div className="flex flex-col gap-4">
              <ul className="flex flex-col gap-1">
                {SECOES.map(([href, rotulo]) => <li key={href}><a href={href} onClick={() => setAberta(false)} className={linkSecao}>{rotulo}</a></li>)}
              </ul>
              <BotaoPrincipal variante="destaque" icone={Heart} para="/doar">Doar por PIX</BotaoPrincipal>
              <BotaoPrincipal variante="secundario" icone={SignIn} para="/entrar">Entrar</BotaoPrincipal>
            </div>
          </Gaveta>
        </div>
      </div>
    </header>
  );
}
