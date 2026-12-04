import { useEffect, useState } from 'react';
import { ArrowCounterClockwise, CalendarPlus, Check, Clock, Copy, House, Trash, Users, Warning, X } from '@/componentes/icones';
import { Aviso } from '@/componentes/Aviso';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { useConfirmar, type PedidoConfirmacao } from '@/componentes/Confirmar';
import { Etiqueta } from '@/componentes/Etiqueta';
import { Pagina } from '@/componentes/Pagina';
import { useAreaResponsavel } from '@/dados/responsavel/AreaResponsavel';
import type { PessoaPendente, VoluntarioPendente } from '@/dados/tipos';
import { useEnvio } from '@/util/useEnvio';

type Aba = 'familias' | 'voluntarios' | 'analise';
type Pedido = { tipo: 'pessoa'; dados: PessoaPendente } | { tipo: 'voluntario'; dados: VoluntarioPendente };
interface Aprovado { nome: string; familiaId?: string; codigo?: string }

// Aprovar é a ação principal (cheio, largura toda); os outros ficam lado a lado e menores.
const menor = '!gap-2 !px-2 !text-apoio';
const JA_RESOLVIDO = 'Esse pedido já foi resolvido';

function Cartao({ pedido, mostrarTipo, aoAprovar, aoErro, aoMudar, pedirConfirmacao }: {
  pedido: Pedido;
  mostrarTipo: boolean;
  aoAprovar: (a: Aprovado) => void;
  aoErro: (texto: string) => void;
  aoMudar: (mensagem: string) => void;
  pedirConfirmacao: (p: PedidoConfirmacao) => void;
}) {
  const { acoes, recarregar } = useAreaResponsavel();
  const { enviar, enviando, erro } = useEnvio();
  const { tipo, dados } = pedido;
  const { nome, status } = dados;

  // O erro sobe para o topo da lista; se o pedido já foi resolvido por outra pessoa, a lista é atualizada.
  useEffect(() => {
    if (!erro) return;
    aoErro(erro);
    if (erro.startsWith(JA_RESOLVIDO)) recarregar().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [erro]);

  const rodar = (fn: () => Promise<void>) => { aoErro(''); void enviar(fn); };
  const aprovar = () => rodar(async () => {
    if (tipo === 'pessoa') aoAprovar({ nome, familiaId: await acoes.aprovarPessoa(dados.id) });
    else aoAprovar({ nome, codigo: await acoes.aprovarVoluntario(dados.id) });
  });
  const mover = (fn: () => Promise<void>, mensagem: string) => rodar(async () => { await fn(); aoMudar(mensagem); });

  return (
    <article aria-label={nome} className="flex flex-col gap-3 rounded-cartao border-2 border-borda bg-cartao p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-titulo">{nome}</h2>
        {mostrarTipo && <Etiqueta tipo="info" icone={tipo === 'pessoa' ? House : Users}>{tipo === 'pessoa' ? 'Família' : 'Voluntário'}</Etiqueta>}
      </div>
      {tipo === 'pessoa' ? (
        <>
          <p className="text-corpo">{dados.endereco}</p>
          <p className="text-corpo text-secundario">{dados.telefone}</p>
          {dados.necessidade && <p className="text-corpo">Precisa de: {dados.necessidade}</p>}
        </>
      ) : (
        <>
          <p className="text-corpo">{dados.idade === null ? 'Idade não informada' : `${dados.idade} anos`} · {dados.casaOracao}</p>
          <p className="text-corpo text-secundario">{dados.telefone} · {dados.disponibilidade} · {dados.possuiCarro ? 'Tem carro' : 'Sem carro'}</p>
        </>
      )}
      <div className="mt-auto flex flex-col gap-2">
        <BotaoPrincipal icone={Check} onClick={aprovar} disabled={enviando}>Aprovar</BotaoPrincipal>
        {status === 'analise' ? (
          <div className="grid grid-cols-2 gap-2">
            <BotaoPrincipal variante="secundario" icone={ArrowCounterClockwise} disabled={enviando} className={menor}
              onClick={() => mover(() => acoes.devolverParaPendentes(tipo, dados.id), `Pedido de ${nome} voltou para pendentes.`)}>Voltar para pendentes</BotaoPrincipal>
            <BotaoPrincipal variante="secundario" icone={Trash} disabled={enviando} className={menor}
              onClick={() => pedirConfirmacao({
                titulo: `Excluir o pedido de ${nome} de vez?`,
                texto: 'Os dados do pedido são apagados e não tem como desfazer.',
                rotuloAcao: 'Excluir de vez',
                icone: Trash,
                aoConfirmar: () => mover(() => acoes.excluirPedido(tipo, dados.id), `Pedido de ${nome} excluído.`),
              })}>Excluir de vez</BotaoPrincipal>
          </div>
        ) : (
          <BotaoPrincipal variante="secundario" icone={Clock} disabled={enviando} className={menor}
            onClick={() => mover(() => acoes.deixarEmAnalise(tipo, dados.id), `Pedido de ${nome} foi para Ver depois.`)}>Ver depois</BotaoPrincipal>
        )}
      </div>
    </article>
  );
}

export function Pedidos() {
  const { estado, recarregar } = useAreaResponsavel();
  const [aba, setAba] = useState<Aba>('familias');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [aprovado, setAprovado] = useState<Aprovado | null>(null);
  const [copiado, setCopiado] = useState(false);
  const { pedir, elemento: confirmacao } = useConfirmar();

  // Pedidos não vêm pelo tempo real: confere ao abrir.
  useEffect(() => { recarregar().catch(() => {}); }, [recarregar]);

  const familias: Pedido[] = estado.pessoasPendentes.map((dados) => ({ tipo: 'pessoa', dados }));
  const voluntarios: Pedido[] = estado.voluntariosPendentes.map((dados) => ({ tipo: 'voluntario', dados }));
  const com = (l: Pedido[], status: string) => l.filter((p) => p.dados.status === status);
  const lista: Record<Aba, Pedido[]> = {
    familias: com(familias, 'pendente'),
    voluntarios: com(voluntarios, 'pendente'),
    analise: [...com(familias, 'analise'), ...com(voluntarios, 'analise')],
  };

  const abas: { id: Aba; rotulo: string; icone: typeof House }[] = [
    { id: 'familias', rotulo: 'Famílias', icone: House },
    { id: 'voluntarios', rotulo: 'Voluntários', icone: Users },
    { id: 'analise', rotulo: 'Ver depois', icone: Clock },
  ];
  const vazio: Record<Aba, string> = { familias: 'Nenhum pedido de família.', voluntarios: 'Nenhum pedido de voluntário.', analise: 'Nenhum pedido para ver depois.' };

  return (
    <Pagina titulo="Pedidos" largo>
      <div className="grid grid-cols-1 gap-2 sm:max-w-2xl sm:grid-cols-3" role="group" aria-label="Tipo de pedido">
        {abas.map(({ id, rotulo, icone: Icone }) => (
          <button key={id} type="button" aria-pressed={aba === id} onClick={() => { setAba(id); setMensagem(''); setErro(''); }}
            className={`flex min-h-toque items-center justify-center gap-2 rounded-botao border-2 text-corpo font-bold ${aba === id ? 'border-primaria bg-primaria text-sobre-primaria' : 'border-primaria bg-cartao text-primaria'}`}>
            <Icone className="h-6 w-6" aria-hidden="true" />
            {rotulo} ({lista[id].length})
          </button>
        ))}
      </div>

      {erro && <Aviso tipo="perigo" icone={Warning}><p role="alert">{erro}</p></Aviso>}
      <p role="status" aria-live="polite" className="text-corpo font-bold text-sucesso">{mensagem}</p>
      {aprovado?.familiaId && (
        <BotaoPrincipal variante="destaque" icone={CalendarPlus} para={`/app/visitas/nova?familia=${aprovado.familiaId}`} className="md:w-auto md:self-start">Marcar visita para ela<span className="sr-only"> {aprovado.nome}</span></BotaoPrincipal>
      )}

      {aprovado?.codigo && (
        <section className="flex flex-col gap-3 rounded-cartao border-2 border-sucesso bg-sucesso-fundo p-4 md:max-w-xl" aria-live="polite">
          <h2 className="text-titulo">Código de {aprovado.nome}</h2>
          <p className="text-corpo">Entregue este código para a pessoa entrar no site:</p>
          <p data-testid="codigo-gerado" className="select-all text-center text-[2.5rem] font-bold tracking-widest text-primaria">{aprovado.codigo}</p>
          <BotaoPrincipal variante="secundario" icone={Copy} onClick={() => {
            // Se a cópia falhar, o código continua na tela, grande e selecionável.
            Promise.resolve().then(() => navigator.clipboard.writeText(aprovado.codigo!)).then(() => setCopiado(true), () => setCopiado(false));
          }}>Copiar código</BotaoPrincipal>
          <p role="status" className="text-corpo font-bold text-sucesso">{copiado ? 'Código copiado.' : ''}</p>
          <BotaoPrincipal variante="secundario" icone={X} onClick={() => setAprovado(null)}>Fechar</BotaoPrincipal>
        </section>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {lista[aba].length === 0 ? <p className="text-corpo text-secundario">{vazio[aba]}</p> : lista[aba].map((p) => (
          <Cartao
            key={`${p.tipo}-${p.dados.id}`}
            pedido={p}
            mostrarTipo={aba === 'analise'}
            aoAprovar={(a) => { setAprovado(a); setCopiado(false); setMensagem(`${a.nome} ${p.tipo === 'pessoa' ? 'aprovada' : 'aprovado'}.`); }}
            aoErro={setErro}
            aoMudar={setMensagem}
            pedirConfirmacao={pedir}
          />
        ))}
      </div>
      {confirmacao}
    </Pagina>
  );
}
