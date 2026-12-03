import { Check, MapPin, Package, Phone, Warning, XCircle } from '@/componentes/icones';
import { useParams } from 'react-router-dom';
import { Aviso } from '@/componentes/Aviso';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { EtiquetaStatus } from '@/componentes/Etiqueta';
import { Pagina } from '@/componentes/Pagina';
import { useAreaResponsavelSeHouver } from '@/dados/responsavel/AreaResponsavel';
import type { Visita } from '@/dados/tipos';
import { pessoaDaVisita, useAreaVoluntarioSeHouver } from '@/dados/voluntario/AreaVoluntario';
import { formatarDataLonga, hojeISO } from '@/util/datas';

export function linkTelefone(telefone: string): string {
  return `tel:+55${telefone.replace(/\D/g, '')}`;
}

// O bairro vem vazio da produção: o mapa usa só o endereço.
export function linkMapa(endereco: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`;
}

export function descreverCesta(visita: Visita): string[] {
  return visita.cesta.map((item) => (item.nome ? [item.quantidade, item.unidade, 'de', item.nome].filter(Boolean).join(' ') : `${item.quantidade} item`));
}

const rotuloSecao = 'text-apoio font-bold uppercase tracking-wider text-secundario';

export function DetalheVisita() {
  const { id } = useParams();
  const responsavel = useAreaResponsavelSeHouver();
  const voluntario = useAreaVoluntarioSeHouver();
  // Os dois têm visitas, pessoas e grupos.
  const area = responsavel?.estado ?? voluntario!.area;
  const visita = area.visitas.find((v) => v.id === id);

  if (!visita) {
    return (
      <Pagina titulo="Visita" voltarPara="/app/visitas">
        <Aviso tipo="perigo" icone={Warning}>Essa visita não foi encontrada.</Aviso>
      </Pagina>
    );
  }

  const pessoa = pessoaDaVisita(area, visita);
  const cesta = descreverCesta(visita);

  return (
    <Pagina titulo={`Visita a ${pessoa.nome}`} voltarPara="/app/visitas">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-corpo text-secundario">{visita.data ? `${formatarDataLonga(visita.data)}${visita.hora ? ` às ${visita.hora}` : ''}` : 'Sem dia marcado'}</p>
        <EtiquetaStatus status={visita.status} />
      </div>

      <div className="flex flex-col divide-y-2 divide-superficie rounded-cartao border-2 border-borda bg-cartao">
        <section className="flex flex-col gap-3 p-4">
          <div className="flex flex-col gap-1">
            <h2 className={rotuloSecao}>Endereço</h2>
            <p className="text-titulo">{pessoa.endereco}</p>
            {pessoa.bairro && <p className="text-corpo text-secundario">{pessoa.bairro}</p>}
          </div>
          {/* Mapa e telefone logo abaixo do endereço: é o que se usa na rua, antes de bater na porta. */}
          <div className="grid gap-3 sm:grid-cols-2">
            <BotaoPrincipal variante="secundario" icone={MapPin} href={linkMapa(pessoa.endereco)}>Abrir no mapa</BotaoPrincipal>
            {pessoa.telefone && <BotaoPrincipal variante="secundario" icone={Phone} href={linkTelefone(pessoa.telefone)}>Ligar para a família</BotaoPrincipal>}
          </div>
        </section>
        <section className="flex flex-col gap-1 p-4">
          <h2 className={rotuloSecao}>Situação</h2>
          <p className="text-corpo">{pessoa.situacao}</p>
        </section>
        <section className="flex flex-col gap-1 p-4">
          <h2 className={rotuloSecao}>Cesta para levar</h2>
          {cesta.length === 0 ? <p className="text-corpo text-secundario">Sem cesta nesta visita.</p> : (
            <ul className="flex flex-col gap-1 text-corpo">
              {cesta.map((item) => <li key={item} className="border-b border-superficie py-1 last:border-b-0">{item}</li>)}
            </ul>
          )}
        </section>
      </div>

      {visita.registro && (
        <section className="flex flex-col gap-2 rounded-cartao border-2 border-sucesso bg-sucesso-fundo p-4">
          <h2 className="text-titulo">Como foi</h2>
          <p className="text-corpo">{visita.registro.relato}</p>
          <p className="text-corpo">Cesta entregue: {visita.registro.cestaEntregue ? 'Sim' : 'Não'}</p>
          {visita.registro.pedidoOracao && <p className="text-corpo">Pedido de oração: {visita.registro.pedidoOracao}</p>}
        </section>
      )}
      {visita.motivoNaoRealizada && (
        <section className="flex flex-col gap-2 rounded-cartao border-2 border-perigo bg-perigo-fundo p-4">
          <h2 className="text-titulo">Por que não aconteceu</h2>
          <p className="text-corpo">{visita.motivoNaoRealizada}</p>
        </section>
      )}

      {visita.status === 'falta' && !responsavel && (
        <div className="flex flex-col gap-3">
          <BotaoPrincipal variante="destaque" icone={Check} para={`/app/visitas/${visita.id}/registrar`}>Registrar visita</BotaoPrincipal>
          <BotaoPrincipal variante="secundario" icone={XCircle} para={`/app/visitas/${visita.id}/registrar?nao=1`}>Não consegui visitar</BotaoPrincipal>
        </div>
      )}
      {visita.status === 'falta' && responsavel && (
        <div className="flex flex-col gap-3 sm:flex-row">
          {(visita.data === '' || visita.data <= hojeISO()) && <BotaoPrincipal variante="destaque" icone={Check} para={`/app/registros/${visita.id}`}>Registrar visita</BotaoPrincipal>}
          <BotaoPrincipal variante="secundario" icone={Package} para={`/app/cestas?visita=${visita.id}`}>Mudar a cesta</BotaoPrincipal>
        </div>
      )}
    </Pagina>
  );
}
