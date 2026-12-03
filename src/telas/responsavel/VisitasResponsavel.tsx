import { CheckCircle, Clock, Plus, Trash, Warning, XCircle, type Icon } from '@/componentes/icones';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Aviso } from '@/componentes/Aviso';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { useConfirmar } from '@/componentes/Confirmar';
import { EtiquetaStatus } from '@/componentes/Etiqueta';
import { Pagina } from '@/componentes/Pagina';
import { Tabela } from '@/componentes/Tabela';
import { useAreaResponsavel } from '@/dados/responsavel/AreaResponsavel';
import { esperandoRegistro, pessoaDaVisita } from '@/dados/responsavel/regras';
import type { StatusVisita } from '@/dados/tipos';
import { ordenarVisitas } from '@/telas/voluntario/visitas';
import { quandoVisita } from '@/util/datas';
import { useEnvio } from '@/util/useEnvio';

const FILTROS: { status: StatusVisita; rotulo: string; icone: Icon; cor: string }[] = [
  { status: 'falta', rotulo: 'Marcadas', icone: Clock, cor: 'border-alerta text-alerta' },
  { status: 'feita', rotulo: 'Feitas', icone: CheckCircle, cor: 'border-sucesso text-sucesso' },
  { status: 'nao_feita', rotulo: 'Não feitas', icone: XCircle, cor: 'border-perigo text-perigo' },
];

export function VisitasResponsavel() {
  const { estado, acoes, recarregar } = useAreaResponsavel();
  const [filtro, setFiltro] = useState<StatusVisita>('falta');
  const [mensagem, setMensagem] = useState('');
  const { enviar, enviando, erro, limparErro } = useEnvio();
  const { pedir, elemento: confirmacao } = useConfirmar();
  const lista = ordenarVisitas(estado.visitas.filter((v) => v.status === filtro));
  const podeRegistrar = new Set(esperandoRegistro(estado).map((v) => v.id));
  const grupo = (id: string) => estado.grupos.find((g) => g.id === id)?.nome ?? '';

  const remover = (id: string, nome: string) => pedir({
    titulo: `Remover a visita de ${nome}?`,
    texto: 'A visita sai da lista do grupo, e a cesta separada para ela volta para o estoque livre.',
    rotuloAcao: 'Remover visita',
    icone: Trash,
    aoConfirmar: () => {
      setMensagem('');
      void enviar(async () => { await acoes.removerVisita(id); setMensagem(`Visita de ${nome} removida.`); })
        // Se a visita mudou enquanto a pessoa mexia, a lista é atualizada.
        .then((ok) => { if (!ok) recarregar().catch(() => {}); });
    },
  });

  return (
    <Pagina titulo="Visitas" largo>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="grid grid-cols-3 gap-2 md:w-[28rem]" role="group" aria-label="Mostrar visitas">
          {FILTROS.map(({ status, rotulo, icone: Icone, cor }) => (
            <button key={status} type="button" aria-pressed={filtro === status} onClick={() => { setFiltro(status); limparErro(); }}
              className={`flex min-h-toque flex-col items-center justify-center gap-1 rounded-botao border-2 px-1 text-apoio font-bold ${filtro === status ? 'border-primaria bg-primaria text-sobre-primaria' : `bg-cartao ${cor}`}`}>
              <Icone className="h-6 w-6" aria-hidden="true" />
              {rotulo}
            </button>
          ))}
        </div>
        <BotaoPrincipal variante="destaque" icone={Plus} para="/app/visitas/nova" className="md:w-auto">Marcar visita</BotaoPrincipal>
      </div>
      <p role="status" aria-live="polite" className="text-corpo font-bold text-sucesso">{mensagem}</p>
      {erro && <Aviso tipo="perigo" icone={Warning}><p role="alert">{erro}</p></Aviso>}
      <Tabela
        legenda="Visitas"
        linhas={lista}
        chave={(v) => v.id}
        vazio="Nenhuma visita aqui."
        colunas={[
          {
            titulo: 'Família',
            // O nome cobre o cartão inteiro (after:inset-0 na linha relative): tocar em qualquer parte abre o detalhe.
            celula: (v) => (
              <Link to={`/app/visitas/${v.id}`} className="text-primaria underline underline-offset-4 after:absolute after:inset-0">
                {pessoaDaVisita(estado, v).nome}
              </Link>
            ),
          },
          { titulo: 'Grupo', celula: (v) => grupo(v.grupoId), secundaria: true },
          { titulo: 'Quando', celula: (v) => quandoVisita(v.data, v.hora) },
          { titulo: 'Situação', celula: (v) => <EtiquetaStatus status={v.status} />, semRotulo: true },
          {
            titulo: 'Ação',
            semRotulo: true,
            celula: (v) => {
              if (v.status !== 'falta') return null;
              const nome = pessoaDaVisita(estado, v).nome;
              return (
                <div className="relative z-10 flex flex-wrap gap-4">
                  {podeRegistrar.has(v.id) && (
                    <Link to={`/app/registros/${v.id}`} className="inline-flex min-h-toque items-center font-bold text-primaria underline">
                      Registrar<span className="sr-only"> visita de {nome}</span>
                    </Link>
                  )}
                  <button type="button" disabled={enviando} onClick={() => remover(v.id, nome)} className="inline-flex min-h-toque items-center font-bold text-perigo underline disabled:text-secundario">
                    Remover<span className="sr-only"> visita de {nome}</span>
                  </button>
                </div>
              );
            },
          },
        ]}
      />
      {confirmacao}
    </Pagina>
  );
}
