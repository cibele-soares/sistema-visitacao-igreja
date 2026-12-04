import { ArrowCounterClockwise, Warning } from '@/componentes/icones';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Aviso } from '@/componentes/Aviso';
import { useConfirmar } from '@/componentes/Confirmar';
import { EtiquetaStatus } from '@/componentes/Etiqueta';
import { Pagina } from '@/componentes/Pagina';
import { Tabela } from '@/componentes/Tabela';
import { useAreaResponsavel } from '@/dados/responsavel/AreaResponsavel';
import { esperandoRegistro, pessoaDaVisita } from '@/dados/responsavel/regras';
import type { Visita } from '@/dados/tipos';
import { ordenarVisitas } from '@/telas/voluntario/visitas';
import { formatarDataCurta, quandoVisita } from '@/util/datas';
import { useEnvio } from '@/util/useEnvio';

// A data do registro (feita) ou a marcada (não feita); sem data vai para o fim.
const dataDoRegistro = (v: Visita) => (v.status === 'feita' ? v.registro?.data : v.data) ?? '';

export function MaisRegistros() {
  const { estado, acoes, recarregar } = useAreaResponsavel();
  const location = useLocation();
  const [mensagem, setMensagem] = useState<string>((location.state as { mensagem?: string } | null)?.mensagem ?? '');
  const { enviar, enviando, erro } = useEnvio();
  const { pedir, elemento: confirmacao } = useConfirmar();
  const esperando = ordenarVisitas(esperandoRegistro(estado));
  const lista = estado.visitas.filter((v) => v.status !== 'falta').sort((a, b) => dataDoRegistro(b).localeCompare(dataDoRegistro(a)));
  const feitas = lista.filter((v) => v.status === 'feita').length;
  const grupo = (id: string) => estado.grupos.find((g) => g.id === id)?.nome ?? '';

  const desfazer = (v: Visita, nome: string) => pedir({
    titulo: `Desfazer o registro da visita de ${nome}?`,
    texto: v.status === 'feita' && v.registro?.cestaEntregue ? 'A visita volta para as marcadas e a cesta volta para o estoque.' : 'A visita volta para as marcadas.',
    rotuloAcao: 'Desfazer registro',
    icone: ArrowCounterClockwise,
    aoConfirmar: () => {
      setMensagem('');
      void enviar(async () => { await acoes.desfazerRegistro(v.id); setMensagem(`Visita de ${nome} voltou para marcadas.`); })
        // Se a visita mudou enquanto a pessoa mexia, a lista é atualizada.
        .then((ok) => { if (!ok) recarregar().catch(() => {}); });
    },
  });

  return (
    <Pagina titulo="Registros de visitas" largo>
      <p className="text-corpo text-secundario">{feitas} {feitas === 1 ? 'visita feita' : 'visitas feitas'}. Registro errado? Use “Desfazer registro” e a visita volta para a lista de marcadas.</p>
      <p role="status" aria-live="polite" className="text-corpo font-bold text-sucesso">{mensagem}</p>
      {erro && <Aviso tipo="perigo" icone={Warning}><p role="alert">{erro}</p></Aviso>}
      {esperando.length > 0 && (
        <section aria-labelledby="t-esperando" className="flex flex-col gap-3">
          <h2 id="t-esperando" className="text-secao">Esperando registro ({esperando.length})</h2>
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {esperando.map((v) => {
              const nome = pessoaDaVisita(estado, v).nome;
              return (
                <li key={v.id} className="flex flex-col gap-2 rounded-cartao border-2 border-borda bg-cartao p-4">
                  <span className="text-titulo">{nome}</span>
                  <span className="text-corpo text-secundario">{quandoVisita(v.data, v.hora)}. {grupo(v.grupoId)}</span>
                  <Link to={`/app/registros/${v.id}`} className="inline-flex min-h-toque items-center font-bold text-primaria underline">
                    Registrar<span className="sr-only"> visita de {nome}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <h2 className="text-secao">Visitas registradas</h2>
      <Tabela
        legenda="Registros de visitas"
        linhas={lista}
        chave={(v) => v.id}
        vazio="Nenhum registro ainda."
        colunas={[
          { titulo: 'Família', celula: (v) => pessoaDaVisita(estado, v).nome },
          { titulo: 'Data', celula: (v) => { const d = dataDoRegistro(v); return d ? formatarDataCurta(d) : 'Sem dia marcado'; } },
          { titulo: 'Grupo', celula: (v) => grupo(v.grupoId) },
          { titulo: 'Situação', celula: (v) => <EtiquetaStatus status={v.status} />, semRotulo: true },
          { titulo: 'Relato', celula: (v) => v.registro?.relato ?? v.motivoNaoRealizada ?? '' },
          { titulo: 'Oração', celula: (v) => v.registro?.pedidoOracao || 'Não informado', secundaria: true },
          {
            titulo: 'Ação',
            semRotulo: true,
            celula: (v) => {
              const nome = pessoaDaVisita(estado, v).nome;
              return (
                <div className="flex flex-wrap gap-4">
                  {v.status === 'feita' && (
                    <Link to={`/app/registros/${v.id}`} className="inline-flex min-h-toque items-center font-bold text-primaria underline">
                      Editar<span className="sr-only"> registro de {nome}</span>
                    </Link>
                  )}
                  <button type="button" disabled={enviando} onClick={() => desfazer(v, nome)}
                    className="inline-flex min-h-toque items-center text-left font-bold text-primaria underline disabled:text-secundario">
                    Desfazer registro<span className="sr-only"> da visita de {nome}</span>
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
