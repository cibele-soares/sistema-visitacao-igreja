import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { Church, HandHeart, Heart, type Icon, MapPin, Package, PaperPlaneTilt, UserPlus, Users } from '@/componentes/icones';
import { ListaPerguntas } from '@/componentes/ListaPerguntas';
import { Marca } from '@/componentes/Marca';
import { Portas } from '@/componentes/Portas';
import { TopoSite } from '@/componentes/TopoSite';
import { CASAS_ORACAO } from '@/lib/casas-oracao';
import { PERGUNTAS } from '@/telas/publico/perguntas';
import { DemoRegistro } from './DemoRegistro';

const PASSOS: { icone: Icon; titulo: string; texto: string }[] = [
  { icone: Package, titulo: 'A comunidade doa', texto: 'Os alimentos chegam às casas de oração e viram cestas básicas.' },
  { icone: Users, titulo: 'Os grupos se organizam', texto: 'Os voluntários se dividem em grupos. Cada grupo tem um líder e recebe as visitas pelo celular.' },
  { icone: MapPin, titulo: 'A visita acontece', texto: 'O grupo leva a cesta, conversa e ora com a família. Depois conta no celular como foi.' },
];

const DEPOIS_VOLUNTARIO = [
  'Você manda seu nome, telefone, idade e a casa de oração que frequenta.',
  'Um responsável liga para combinar.',
  'Você entra num grupo e recebe as visitas pelo celular.',
];

const DEPOIS_INDICACAO = [
  'Você manda o nome, o telefone e o endereço da família.',
  'A equipe liga para conhecer a situação.',
  'Um grupo marca a visita e leva a cesta.',
];

function Secao({ id, titulo, subtitulo, children, className = '' }: { id: string; titulo: string; subtitulo?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={`t-${id}`} className={className}>
      <div className="mx-auto max-w-6xl px-tela py-14 md:py-24">
        <h2 id={`t-${id}`} className="text-[1.75rem] leading-tight md:text-[2.75rem]">{titulo}</h2>
        {subtitulo && <p className="mt-3 max-w-2xl text-corpo text-secundario md:text-[1.25rem]">{subtitulo}</p>}
        <div className="mt-8 md:mt-12">{children}</div>
      </div>
    </section>
  );
}

function ListaDepois({ itens }: { itens: string[] }) {
  return (
    <ol className="flex flex-col gap-3">
      {itens.map((texto, i) => (
        <li key={texto} className="flex items-start gap-3 text-corpo">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-botao bg-primaria font-titulo text-sobre-primaria" aria-hidden="true">{i + 1}</span>
          <span><span className="sr-only">Passo {i + 1}: </span>{texto}</span>
        </li>
      ))}
    </ol>
  );
}

function Caminho({ id, icone: Icone, titulo, texto, depois, botao, para }: { id: string; icone: Icon; titulo: string; texto: string; depois: string[]; botao: string; para: string }) {
  return (
    <article aria-labelledby={id} className="flex flex-col gap-5 rounded-cartao border-2 border-borda bg-cartao p-6 md:p-8">
      <Icone className="h-10 w-10 text-primaria" aria-hidden="true" />
      <h3 id={id} className="text-[1.5rem] leading-tight">{titulo}</h3>
      <p className="text-corpo">{texto}</p>
      <div className="flex flex-col gap-2">
        <p className="text-apoio font-bold uppercase tracking-wider text-destaque-texto">O que acontece depois</p>
        <ListaDepois itens={depois} />
      </div>
      <BotaoPrincipal icone={Icone} para={para} className="mt-auto">{botao}</BotaoPrincipal>
    </article>
  );
}

function LinkRodape({ para, children }: { para: string; children: ReactNode }) {
  return <Link to={para} className="flex min-h-toque items-center text-corpo underline underline-offset-4">{children}</Link>;
}

export function Landing() {
  return (
    <>
      <TopoSite />

      <main id="inicio">
        <section className="overflow-hidden bg-primaria text-sobre-primaria">
          <div className="mx-auto grid max-w-6xl items-end gap-10 px-tela pt-12 md:grid-cols-[1.1fr_1fr] md:pt-24">
            <div className="flex flex-col gap-6 md:pb-24">
              <p className="text-apoio font-bold uppercase tracking-wider">Ação de Visitação da Igreja</p>
              <h1 className="text-[2rem] leading-[1.1] md:text-[3.75rem]">A igreja abre a porta para quem precisa.</h1>
              <p className="max-w-xl text-corpo md:text-[1.25rem]">
                Voluntários da igreja levam cesta básica, conversa e oração para famílias que estão passando por um momento difícil.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <BotaoPrincipal variante="destaque" icone={HandHeart} href="#como-ajudar" className="sm:w-auto">Quero ajudar</BotaoPrincipal>
                <BotaoPrincipal variante="secundario" icone={Heart} para="/doar" className="sm:w-auto">Doar por PIX</BotaoPrincipal>
              </div>
            </div>
            <Portas abertas={4} className="w-full" />
          </div>
        </section>

        <Secao id="como-ajudar" titulo="Como ajudar" subtitulo="Escolha o jeito que cabe no seu tempo. A equipe liga para combinar o resto.">
          <div className="grid gap-6 md:grid-cols-2">
            <Caminho id="t-ser-voluntario" icone={HandHeart} titulo="Seja voluntário" texto="Uma visita por mês já ajuda. Você entra num grupo perto de casa." depois={DEPOIS_VOLUNTARIO} botao="Quero ser voluntário" para="/ser-voluntario" />
            <Caminho id="t-indicar" icone={UserPlus} titulo="Indique uma família" texto="Conhece alguém passando por um momento difícil? Conte para a gente." depois={DEPOIS_INDICACAO} botao="Indicar uma família" para="/indicar" />
          </div>
          <section id="doar" aria-labelledby="t-doar" className="mt-6 flex flex-col gap-4 rounded-cartao border-2 border-borda bg-cartao p-6 md:flex-row md:items-center md:justify-between md:p-8">
            <div className="flex flex-col gap-2">
              <h3 id="t-doar" className="text-[1.5rem] leading-tight">Doe por PIX</h3>
              <p className="text-corpo text-secundario">Qualquer valor ajuda a montar as cestas básicas.</p>
            </div>
            <BotaoPrincipal variante="destaque" icone={Heart} para="/doar" className="md:w-auto">Doar por PIX</BotaoPrincipal>
          </section>
        </Secao>

        <Secao id="como-funciona" titulo="Como funciona" className="border-y-2 border-borda bg-cartao">
          <div className="grid gap-10 md:grid-cols-2">
            <ol className="flex flex-col gap-6">
              {PASSOS.map(({ icone: Icone, titulo, texto }, i) => (
                <li key={titulo} className="flex gap-4 border-b-2 border-superficie pb-6 last:border-b-0 last:pb-0">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-botao bg-primaria font-titulo text-titulo text-sobre-primaria" aria-hidden="true">{i + 1}</span>
                  <div className="flex flex-col gap-1">
                    <h3 className="flex items-center gap-2 text-titulo"><Icone className="h-6 w-6 text-primaria" aria-hidden="true" />{titulo}</h3>
                    <p className="text-corpo text-secundario">{texto}</p>
                  </div>
                </li>
              ))}
            </ol>
            <section id="veja" aria-labelledby="t-veja" className="flex flex-col gap-3">
              <h3 id="t-veja" className="text-titulo">Veja o sistema funcionando</h3>
              <p className="text-corpo text-secundario">Este é o cartão que o voluntário vê no celular. Toque em Registrar visita: a porta de uma casa se abre.</p>
              <DemoRegistro />
            </section>
          </div>
        </Secao>

        <Secao id="onde" titulo="Onde estamos" subtitulo="Casas de oração que recebem doações e organizam os grupos.">
          <div className="grid gap-8 md:grid-cols-2">
            {CASAS_ORACAO.map(({ cidade, casas }) => (
              <div key={cidade} className="flex flex-col gap-3">
                <h3 className="text-secao">{cidade}</h3>
                <ul className="flex flex-wrap gap-2">
                  {casas.map((casa) => (
                    <li key={casa} className="flex items-center gap-2 rounded-botao border-2 border-borda bg-cartao px-3 py-2 text-corpo">
                      <Church className="h-5 w-5 text-primaria" aria-hidden="true" />{casa}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Secao>

        <Secao id="duvidas" titulo="Dúvidas frequentes" className="border-t-2 border-borda bg-cartao">
          <div className="flex max-w-3xl flex-col gap-3">
            <ListaPerguntas perguntas={PERGUNTAS} />
            <BotaoPrincipal variante="secundario" icone={PaperPlaneTilt} para="/duvidas" className="mt-2 sm:w-auto sm:self-start">Mandar minha pergunta</BotaoPrincipal>
          </div>
        </Secao>

        <section aria-labelledby="t-final" className="bg-primaria text-sobre-primaria">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-tela py-14 md:py-20">
            <h2 id="t-final" className="max-w-3xl text-[1.75rem] leading-tight md:text-[2.5rem]">Conhece alguém precisando de uma visita?</h2>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <BotaoPrincipal variante="destaque" icone={UserPlus} para="/indicar" className="sm:w-auto">Indicar uma família</BotaoPrincipal>
              <BotaoPrincipal variante="secundario" icone={HandHeart} para="/ser-voluntario" className="sm:w-auto">Quero ser voluntário</BotaoPrincipal>
              <BotaoPrincipal variante="secundario" icone={Heart} para="/doar" className="sm:w-auto">Doar por PIX</BotaoPrincipal>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-casa text-sobre-primaria">
        <div className="mx-auto grid max-w-6xl gap-8 px-tela py-12 md:grid-cols-4">
          <div className="flex flex-col gap-3 md:col-span-2">
            <Marca claro />
            <p className="max-w-sm text-corpo">Ação de Visitação da Igreja, nas casas de oração de Amparo e Monte Alegre do Sul.</p>
          </div>
          <nav aria-label="Ajude" className="flex flex-col">
            <h2 className="mb-2 text-titulo">Ajude</h2>
            <LinkRodape para="/doar">Doar por PIX</LinkRodape>
            <LinkRodape para="/indicar">Indicar uma família</LinkRodape>
            <LinkRodape para="/ser-voluntario">Quero ser voluntário</LinkRodape>
          </nav>
          <nav aria-label="Acesso" className="flex flex-col">
            <h2 className="mb-2 text-titulo">Acesso</h2>
            <LinkRodape para="/entrar">Entrar</LinkRodape>
          </nav>
        </div>
        <div className="border-t-2 border-primaria">
          <nav aria-label="Documentos" className="mx-auto flex max-w-6xl flex-wrap gap-x-6 px-tela py-2">
            <LinkRodape para="/termos">Termos de uso</LinkRodape>
            <LinkRodape para="/privacidade">Política de privacidade</LinkRodape>
          </nav>
        </div>
      </footer>
    </>
  );
}
