import { Minus, Plus } from '@/componentes/icones';
import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Gaveta } from '@/componentes/Gaveta';
import { Pagina } from '@/componentes/Pagina';
import { ABAS_ESTOQUE, AbasSecao } from '@/componentes/AbasSecao';
import { useAreaResponsavel } from '@/dados/responsavel/AreaResponsavel';
import { textoDoErro } from '@/dados/responsavel/erros';
import { estoqueDisponivel, pessoaDaVisita } from '@/dados/responsavel/regras';
import type { Visita } from '@/dados/tipos';
import { ordenarVisitas } from '@/telas/voluntario/visitas';
import { quandoVisita } from '@/util/datas';
import { useEnvio } from '@/util/useEnvio';

const botao = 'flex min-h-toque w-14 shrink-0 items-center justify-center rounded-botao border-2 border-primaria bg-cartao text-primaria disabled:border-borda disabled:text-secundario';

export function Cestas() {
  const { estado } = useAreaResponsavel();
  const [params] = useSearchParams();
  // ?visita=<id> (vindo de "Montar a cesta" ou "Mudar a cesta"): só o cartão dessa visita, sem rolar a lista toda.
  const so = params.get('visita');
  const marcadas = ordenarVisitas(estado.visitas.filter((v) => v.status === 'falta' && (!so || v.id === so)));

  return (
    <Pagina titulo="Cestas" largo>
      <AbasSecao rotulo="Estoque" itens={ABAS_ESTOQUE} />
      <p className="text-corpo text-secundario">Escolha o que vai em cada cesta. O número livre já desconta o que está separado para outras visitas.</p>
      {so && <Link to="/app/cestas" className="flex min-h-toque items-center self-start text-corpo font-bold text-primaria underline underline-offset-4">Ver todas as cestas</Link>}
      {marcadas.length === 0 && <p className="text-corpo text-secundario">Nenhuma visita marcada. Marque uma visita primeiro.</p>}
      {estado.alimentos.length === 0 && <p className="text-corpo text-secundario">Nenhum alimento no estoque.</p>}
      <div className="grid gap-6 lg:grid-cols-2">
        {marcadas.map((v) => <CartaoCesta key={v.id} visita={v} />)}
      </div>
    </Pagina>
  );
}

// Só o que já está na cesta aparece; o resto entra pela gaveta "Adicionar alimento". Cartão curto no celular.
function CartaoCesta({ visita }: { visita: Visita }) {
  const { estado, acoes } = useAreaResponsavel();
  const { enviar, enviando } = useEnvio();
  const [erro, setErro] = useState<{ alimentoId: string; texto: string } | null>(null);
  const [gaveta, setGaveta] = useState(false);
  // Campo apagado para digitar outro número: fica vazio na tela, sem tirar o alimento da cesta. Tirar é com o "-".
  const [rascunho, setRascunho] = useState<{ alimentoId: string; valor: string } | null>(null);
  const [aviso, setAviso] = useState('');
  const adicionar = useRef<HTMLButtonElement>(null);
  const nome = pessoaDaVisita(estado, visita).nome;
  const titulo = `cesta-${visita.id}`;
  // Na ordem do estoque: definirItemCesta põe o item mudado no fim da cesta, e o botão não pode fugir do dedo.
  const naCesta = estado.alimentos.flatMap((alimento) => {
    const item = visita.cesta.find((i) => i.alimentoId === alimento.id);
    return item ? [{ alimento, quantidade: item.quantidade }] : [];
  });
  const fora = estado.alimentos.filter((a) => !visita.cesta.some((i) => i.alimentoId === a.id));

  const mudar = async (alimentoId: string, quantidade: number) => {
    const alimento = estado.alimentos.find((a) => a.id === alimentoId)!;
    const livre = estoqueDisponivel(estado, alimentoId, visita.id);
    setAviso('');
    if (quantidade > livre) {
      setErro({ alimentoId, texto: `Só tem ${livre} ${alimento.unidade} de ${alimento.nome} livre.` });
      return;
    }
    setErro(null);
    await enviar(async () => {
      try {
        await acoes.definirItemCesta(visita.id, alimentoId, Math.max(0, quantidade));
      } catch (e) {
        // O banco diz quanto ainda está livre (alguém pode ter reservado antes); o campo volta ao valor salvo.
        const livreNoBanco = /Disponível para reserva: (\d+)/.exec((e as Error)?.message ?? '')?.[1];
        setRascunho(null);
        setErro({ alimentoId, texto: livreNoBanco ? `Só tem ${livreNoBanco} ${alimento.unidade} de ${alimento.nome} livre.` : textoDoErro(e) });
        return;
      }
      // O item some da lista: avisa e põe o foco num lugar que continua na tela.
      if (quantidade <= 0) {
        setAviso(`${alimento.nome} tirado da cesta.`);
        adicionar.current?.focus();
      }
    });
  };

  // Digitar só mexe no rascunho; salva ao sair do campo ou no Enter (senão "10" salvaria o 1 e perderia o 0).
  const confirmando = useRef(false);
  const confirmar = async (alimentoId: string, atual: number) => {
    if (rascunho?.alimentoId !== alimentoId || confirmando.current) return;
    const n = Number(rascunho.valor);
    if (rascunho.valor.trim() === '' || !(n > 0) || !Number.isInteger(n) || n === atual) { setRascunho(null); return; }
    confirmando.current = true;
    try { await mudar(alimentoId, n); } finally { confirmando.current = false; setRascunho(null); }
  };

  return (
    <section aria-labelledby={titulo} className="flex flex-col gap-3 rounded-cartao border-2 border-borda bg-cartao p-4">
      <h2 id={titulo} className="text-titulo">Cesta de {nome}</h2>
      <p className="text-corpo text-secundario">{quandoVisita(visita.data, visita.hora)}</p>
      <p role="status" aria-live="polite" className="text-corpo font-bold text-sucesso">{aviso}</p>
      {naCesta.length === 0 && <p className="text-corpo text-secundario">Nada na cesta ainda.</p>}
      <ul className="flex flex-col divide-y-2 divide-superficie">
        {naCesta.map(({ alimento: a, quantidade }) => {
          const livre = estoqueDisponivel(estado, a.id, visita.id);
          const noLimite = quantidade >= livre;
          return (
            <li key={a.id} className="flex flex-wrap items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <span className="block text-corpo font-bold">{a.nome}</span>
                <span id={`livre-${visita.id}-${a.id}`} className="text-apoio text-secundario">{noLimite ? 'Sem mais estoque livre' : `${livre} ${a.unidade} livres`}</span>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" aria-label={`Tirar 1 ${a.unidade} de ${a.nome}`} disabled={enviando} onClick={() => void mudar(a.id, quantidade - 1)} className={botao}>
                  <Minus className="h-6 w-6" aria-hidden="true" />
                </button>
                <input
                  aria-label={`Quantidade de ${a.nome}`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  disabled={enviando}
                  value={rascunho?.alimentoId === a.id ? rascunho.valor : quantidade}
                  onChange={(e) => setRascunho({ alimentoId: a.id, valor: e.target.value })}
                  onBlur={() => void confirmar(a.id, quantidade)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void confirmar(a.id, quantidade); } }}
                  className="min-h-toque w-20 rounded-botao border-2 border-borda bg-cartao text-center text-titulo disabled:text-secundario"
                />
                {/* Sem estoque livre o "+" trava: tocar e nada acontecer confunde mais que o botão apagado. */}
                <button type="button" aria-label={`Pôr mais 1 ${a.unidade} de ${a.nome}`} disabled={noLimite || enviando} aria-describedby={`livre-${visita.id}-${a.id}`} onClick={() => void mudar(a.id, quantidade + 1)} className={botao}>
                  <Plus className="h-6 w-6" aria-hidden="true" />
                </button>
              </div>
              {erro?.alimentoId === a.id && <p role="alert" className="w-full text-corpo font-bold text-perigo">{erro.texto}</p>}
            </li>
          );
        })}
      </ul>
      <Gaveta
        titulo={`Adicionar alimento à cesta de ${nome}`}
        aberta={gaveta}
        aoMudar={setGaveta}
        gatilho={
          <button ref={adicionar} type="button" disabled={enviando} className="flex min-h-toque w-full items-center justify-center gap-3 rounded-botao border-2 border-primaria bg-cartao px-5 py-3 text-corpo font-bold text-primaria disabled:border-borda disabled:text-secundario">
            <Plus className="h-6 w-6 shrink-0" aria-hidden="true" />Adicionar alimento
          </button>
        }
      >
        {fora.length === 0 ? (
          <p className="text-corpo text-secundario">Todos os alimentos já estão nesta cesta.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {fora.map((a) => {
              const livre = estoqueDisponivel(estado, a.id, visita.id);
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    disabled={livre === 0}
                    onClick={() => { void mudar(a.id, 1); setGaveta(false); }}
                    className="flex min-h-toque w-full items-center justify-between gap-3 rounded-botao border-2 border-borda bg-cartao px-4 text-left text-corpo disabled:text-secundario"
                  >
                    <span className="font-bold">{a.nome}</span>
                    <span className="text-apoio text-secundario">{livre === 0 ? 'Sem estoque livre' : `${livre} ${a.unidade} livres`}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Gaveta>
    </section>
  );
}
