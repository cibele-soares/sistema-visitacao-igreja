import { Crown, Plus, Trash, Warning, X } from '@/componentes/icones';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Aviso } from '@/componentes/Aviso';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { CaixaMarcar, Campo, CampoSelecao } from '@/componentes/Campo';
import { useConfirmar } from '@/componentes/Confirmar';
import { Etiqueta } from '@/componentes/Etiqueta';
import { Pagina } from '@/componentes/Pagina';
import { ABAS_PESSOAS, AbasSecao } from '@/componentes/AbasSecao';
import { useAreaResponsavel } from '@/dados/responsavel/AreaResponsavel';
import { agruparPor, disponibilidadeDoGrupo, diasDe, grupoTemVisitas } from '@/dados/responsavel/regras';
import { useEnvio } from '@/util/useEnvio';

export function Grupos() {
  const { estado, acoes } = useAreaResponsavel();
  const [aberto, setAberto] = useState(false);
  const [nomeGrupo, setNomeGrupo] = useState('');
  const [marcados, setMarcados] = useState<string[]>([]);
  const [lider, setLider] = useState('');
  const [trocando, setTrocando] = useState<string | null>(null);
  // Depois de escolher o líder, o seletor some e o foco volta ao botão Trocar líder daquele grupo.
  const voltarFocoPara = useRef<string | null>(null);
  useEffect(() => {
    if (trocando || !voltarFocoPara.current) return;
    document.getElementById(`trocar-${voltarFocoPara.current}`)?.focus();
    voltarFocoPara.current = null;
  }, [trocando]);
  const [erros, setErros] = useState<{ nome?: string; voluntarios?: string; lider?: string }>({});
  const [mensagem, setMensagem] = useState('');
  const [erroRemover, setErroRemover] = useState('');
  const criando = useEnvio();
  const acaoNaLista = useEnvio();
  const { pedir, elemento: confirmacao } = useConfirmar();
  const nome = (id: string) => estado.voluntarios.find((v) => v.id === id)?.nome ?? 'Não informado';
  // Desmarcar quem era o líder escolhido limpa o líder: ele precisa estar no grupo.
  const alternar = (id: string) => {
    setMarcados((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
    if (id === lider) setLider('');
  };

  const fechar = () => { setNomeGrupo(''); setMarcados([]); setLider(''); setErros({}); setAberto(false); criando.limparErro(); };
  const limparAvisos = () => { setMensagem(''); setErroRemover(''); acaoNaLista.limparErro(); };

  const remover = (id: string, nomeDoGrupo: string) => {
    limparAvisos();
    // Qualquer visita prende o grupo: o banco apagaria o histórico junto (visitas.grupo_id em cascata).
    if (grupoTemVisitas(estado, id)) {
      setErroRemover(`${nomeDoGrupo} tem visitas e não pode ser removido. Remova as visitas marcadas antes; visitas registradas guardam o histórico do grupo.`);
      return;
    }
    pedir({
      titulo: `Remover o ${nomeDoGrupo}?`,
      texto: 'Os voluntários continuam cadastrados. Só o grupo sai da lista.',
      rotuloAcao: 'Remover grupo',
      icone: Trash,
      aoConfirmar: () => {
        void acaoNaLista.enviar(async () => {
          await acoes.removerGrupo(id);
          setMensagem(`${nomeDoGrupo} removido.`);
        });
      },
    });
  };

  const trocarLider = async (grupoId: string, nomeDoGrupo: string, voluntarioId: string) => {
    limparAvisos();
    const ok = await acaoNaLista.enviar(() => acoes.definirLider(grupoId, voluntarioId));
    if (!ok) return;
    setMensagem(`${nome(voluntarioId)} é líder do ${nomeDoGrupo}.`);
    voltarFocoPara.current = grupoId;
    setTrocando(null);
  };

  const criar = async (evento: FormEvent) => {
    evento.preventDefault();
    const novos = {
      nome: nomeGrupo.trim() ? undefined : 'Escreva o nome do grupo.',
      voluntarios: marcados.length ? undefined : 'Marque pelo menos um voluntário.',
      lider: lider ? undefined : 'Escolha o líder do grupo.',
    };
    setErros(novos);
    if (novos.nome || novos.voluntarios || novos.lider) return;
    const ok = await criando.enviar(() => acoes.criarGrupo(nomeGrupo.trim(), marcados, lider));
    if (!ok) return;
    setMensagem(`${nomeGrupo.trim()} criado, com ${nome(lider)} como líder.`);
    fechar();
  };

  return (
    <Pagina titulo="Montagem dos grupos" largo>
      <AbasSecao rotulo="Pessoas" itens={ABAS_PESSOAS} />
      <p role="status" aria-live="polite" className="text-corpo font-bold text-sucesso">{mensagem}</p>
      {(erroRemover || acaoNaLista.erro) && <Aviso tipo="perigo" icone={Warning}><p role="alert">{erroRemover || acaoNaLista.erro}</p></Aviso>}

      {/* Lista primeiro: o formulário (longo, com todos os voluntários) só abre quando pedido. */}
      {aberto ? (
        <form onSubmit={criar} noValidate aria-labelledby="t-novo-grupo" className="flex flex-col gap-5 rounded-cartao border-2 border-borda bg-cartao p-4 lg:max-w-2xl">
          <h2 id="t-novo-grupo" className="text-secao">Novo grupo</h2>
          <Campo id="nome-grupo" rotulo="Nome do grupo" autoFocus value={nomeGrupo} onChange={(e) => setNomeGrupo(e.target.value)} erro={erros.nome} />
          <fieldset className="flex flex-col gap-4">
            <legend className="mb-2 text-titulo">Voluntários</legend>
            {agruparPor(estado.voluntarios, (v) => (diasDe(v.disponibilidade) ? v.disponibilidade : 'Outros horários')).map(([disp, lista]) => (
              <div key={disp} className="flex flex-col gap-2">
                <h3 className="text-apoio font-semibold text-secundario">{disp}</h3>
                {lista.map((v) => <CaixaMarcar key={v.id} rotulo={v.nome} marcado={marcados.includes(v.id)} aoMudar={() => alternar(v.id)} />)}
              </div>
            ))}
            {erros.voluntarios && <p role="alert" className="text-corpo font-bold text-perigo">{erros.voluntarios}</p>}
          </fieldset>
          <CampoSelecao id="lider-novo" rotulo="Líder do grupo" value={lider} onChange={(e) => setLider(e.target.value)} exemplo="Só aparecem as pessoas marcadas acima." erro={erros.lider}>
            <option value="">Escolha</option>
            {marcados.map((id) => <option key={id} value={id}>{nome(id)}</option>)}
          </CampoSelecao>
          {criando.erro && <Aviso tipo="perigo" icone={Warning}><p role="alert">{criando.erro}</p></Aviso>}
          <div className="flex flex-col gap-2 sm:flex-row">
            <BotaoPrincipal type="submit" variante="destaque" icone={Plus} disabled={criando.enviando} className="sm:w-auto">{criando.enviando ? 'Salvando…' : 'Criar grupo'}</BotaoPrincipal>
            <BotaoPrincipal variante="secundario" icone={X} onClick={fechar} className="sm:w-auto">Cancelar</BotaoPrincipal>
          </div>
        </form>
      ) : (
        <BotaoPrincipal variante="destaque" icone={Plus} onClick={() => { setAberto(true); limparAvisos(); }} className="md:w-auto md:self-start">Adicionar grupo</BotaoPrincipal>
      )}

      <section aria-labelledby="t-grupos" className="flex flex-col gap-4">
        <h2 id="t-grupos" className="text-secao">Grupos ({estado.grupos.length})</h2>
        {estado.grupos.length === 0 && <p className="text-corpo text-secundario">Nenhum grupo criado.</p>}
        {agruparPor(estado.grupos, (g) => disponibilidadeDoGrupo(estado, g)).map(([disp, grupos], i) => (
          <div key={disp} role="group" aria-labelledby={`disp-${i}`} className="flex flex-col gap-3">
            <h3 id={`disp-${i}`} className="text-titulo text-secundario">{disp}</h3>
            <div className="grid gap-4 md:grid-cols-2">
              {grupos.map((g) => (
                <article key={g.id} aria-label={g.nome} className="flex flex-col gap-2 rounded-cartao border-2 border-borda bg-cartao p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-titulo">{g.nome}</h4>
                    {g.liderId ? <Etiqueta tipo="info" icone={Crown}>{nome(g.liderId)}</Etiqueta> : <span className="text-apoio text-secundario">Sem líder</span>}
                  </div>
                  <p className="text-corpo">{g.voluntarioIds.map(nome).join(', ')}</p>
                  {trocando === g.id && (
                    <CampoSelecao
                      id={`lider-${g.id}`}
                      rotulo={`Líder do ${g.nome}`}
                      autoFocus
                      disabled={acaoNaLista.enviando}
                      value={g.liderId}
                      onChange={(e) => { if (e.target.value) void trocarLider(g.id, g.nome, e.target.value); }}
                    >
                      {!g.liderId && <option value="">Escolha</option>}
                      {g.voluntarioIds.map((id) => <option key={id} value={id}>{nome(id)}</option>)}
                    </CampoSelecao>
                  )}
                  <div className="flex flex-wrap gap-4">
                    {trocando !== g.id && (
                      <button type="button" id={`trocar-${g.id}`} aria-label={`Trocar líder do ${g.nome}`} onClick={() => { setTrocando(g.id); limparAvisos(); }} className="inline-flex min-h-toque items-center gap-2 font-bold text-primaria underline">
                        <Crown className="h-5 w-5" aria-hidden="true" />Trocar líder
                      </button>
                    )}
                    <button type="button" aria-label={`Remover ${g.nome}`} onClick={() => remover(g.id, g.nome)} className="inline-flex min-h-toque items-center gap-2 font-bold text-perigo underline">
                      <Trash className="h-5 w-5" aria-hidden="true" />Remover
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ))}
      </section>
      {confirmacao}
    </Pagina>
  );
}
