import { Check, Clock, Copy, Crown, Package, PencilSimple, UserPlus, Warning, X } from '@/componentes/icones';
import { useState, type FormEvent } from 'react';
import { Aviso } from '@/componentes/Aviso';
import { BotaoEscolha } from '@/componentes/BotaoEscolha';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { CaixaMarcar, Campo, CampoSelecao } from '@/componentes/Campo';
import { CampoTelefone } from '@/componentes/CampoTelefone';
import { useConfirmar } from '@/componentes/Confirmar';
import { Etiqueta } from '@/componentes/Etiqueta';
import { Pagina } from '@/componentes/Pagina';
import { ABAS_PESSOAS, AbasSecao } from '@/componentes/AbasSecao';
import { Tabela } from '@/componentes/Tabela';
import { useAreaResponsavel } from '@/dados/responsavel/AreaResponsavel';
import { diasDe } from '@/dados/responsavel/regras';
import type { Voluntario } from '@/dados/tipos';
import { CASAS_ORACAO } from '@/lib/casas-oracao';
import { ERRO_TELEFONE } from '@/telas/publico/IndicarFamilia';
import { DIAS } from '@/telas/publico/QueroSerVoluntario';
import { quandoVisita } from '@/util/datas';
import { formatarTelefone, telefoneValido } from '@/util/telefone';
import { useEnvio } from '@/util/useEnvio';

// Pedidos de voluntário ficam só em Pedidos; aqui é quem já entrou e a presença nas visitas.
type Aba = 'lista' | 'presenca';
type AoCodigo = (c: { nome: string; codigo: string }) => void;

// Se a cópia falhar, o código continua na tela e nada é anunciado.
const copiar = (texto: string, aoCopiar: () => void) => { Promise.resolve().then(() => navigator.clipboard.writeText(texto)).then(aoCopiar, () => {}); };

// `atual` entra na lista quando é uma casa antiga que não está mais nas opções, para não sumir ao editar.
export function OpcoesCasas({ atual = '' }: { atual?: string }) {
  const conhecida = CASAS_ORACAO.some(({ casas }) => casas.includes(atual));
  return (
    <>
      {atual && !conhecida && <option value={atual}>{atual}</option>}
      {CASAS_ORACAO.map(({ cidade, casas }) => (
        <optgroup key={cidade} label={cidade}>
          {casas.map((casa) => <option key={casa} value={casa}>{casa}</option>)}
        </optgroup>
      ))}
    </>
  );
}

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: 'lista', rotulo: 'Lista geral' },
  { id: 'presenca', rotulo: 'Presença' },
];

export function Voluntarios() {
  const [aba, setAba] = useState<Aba>('lista');
  const [codigo, setCodigo] = useState<{ nome: string; codigo: string } | null>(null);
  const [copiado, setCopiado] = useState(false);

  return (
    <Pagina titulo="Voluntários" largo>
      <AbasSecao rotulo="Pessoas" itens={ABAS_PESSOAS} />
      <div className="grid grid-cols-2 gap-2 md:max-w-md" role="group" aria-label="Visão dos voluntários">
        {ABAS.map(({ id, rotulo }) => (
          <button key={id} type="button" aria-pressed={aba === id} onClick={() => { setAba(id); setCodigo(null); setCopiado(false); }}
            className={`flex min-h-toque items-center justify-center rounded-botao border-2 border-primaria px-2 text-corpo font-bold ${aba === id ? 'bg-primaria text-sobre-primaria' : 'bg-cartao text-primaria'}`}>
            {rotulo}
          </button>
        ))}
      </div>

      {codigo && (
        <section className="flex flex-col gap-3 rounded-cartao border-2 border-sucesso bg-sucesso-fundo p-4 md:max-w-xl" aria-live="polite">
          <h2 className="text-titulo">Código de {codigo.nome}</h2>
          <p className="text-corpo">Entregue este código para a pessoa entrar no site:</p>
          <p data-testid="codigo-gerado" className="select-all text-center text-[2.5rem] font-bold tracking-widest text-primaria">{codigo.codigo}</p>
          <BotaoPrincipal variante="secundario" icone={Copy} onClick={() => copiar(codigo.codigo, () => setCopiado(true))}>Copiar código</BotaoPrincipal>
          <p role="status" className="text-corpo font-bold text-sucesso">{copiado ? 'Código copiado.' : ''}</p>
        </section>
      )}

      {aba === 'lista' && <ListaGeral aoCadastrar={(c) => { setCodigo(c); setCopiado(false); }} />}
      {aba === 'presenca' && <Presenca />}
    </Pagina>
  );
}

function ListaGeral({ aoCadastrar }: { aoCadastrar: AoCodigo }) {
  const { estado, acoes } = useAreaResponsavel();
  const [casa, setCasa] = useState('');
  const [cadastrando, setCadastrando] = useState(false);
  const [editando, setEditando] = useState<Voluntario | null>(null);
  const [mensagem, setMensagem] = useState('');
  const movendo = useEnvio();
  const { pedir, elemento: confirmacao } = useConfirmar();
  const lista = casa ? estado.voluntarios.filter((v) => v.casaOracao === casa) : estado.voluntarios;
  const lideres = new Set(estado.grupos.map((g) => g.liderId));

  if (cadastrando) {
    return <NovoVoluntario aoFechar={() => setCadastrando(false)} aoSalvar={(c) => { setCadastrando(false); aoCadastrar(c); }} />;
  }
  if (editando) {
    return <NovoVoluntario inicial={editando} aoFechar={() => setEditando(null)} aoSalvar={({ nome }) => { setEditando(null); setMensagem(`Cadastro de ${nome} atualizado.`); }} />;
  }

  const mover = (v: Voluntario) => pedir({
    titulo: `Mover ${v.nome} para Ver depois?`,
    texto: 'A pessoa sai da lista e dos grupos, o código deixa de funcionar e o pedido fica em Pedidos, na aba Voluntários.',
    rotuloAcao: 'Mover para Ver depois',
    icone: Clock,
    aoConfirmar: () => {
      setMensagem('');
      void movendo.enviar(async () => {
        await acoes.moverVoluntarioParaAnalise(v.id);
        setMensagem(`${v.nome} foi para Pedidos, na aba Voluntários, marcado como Ver depois.`);
      });
    },
  });

  return (
    <>
      <p role="status" aria-live="polite" className="text-corpo font-bold text-sucesso">{mensagem}</p>
      {movendo.erro && <Aviso tipo="perigo" icone={Warning}><p role="alert">{movendo.erro}</p></Aviso>}
      <div className="flex flex-col gap-4 md:flex-row md:items-end">
        <div className="md:w-80">
          <CampoSelecao id="filtro-casa" rotulo="Casa de oração" value={casa} onChange={(e) => setCasa(e.target.value)}>
            <option value="">Todas</option>
            <OpcoesCasas />
          </CampoSelecao>
        </div>
        <BotaoPrincipal variante="destaque" icone={UserPlus} onClick={() => { setCadastrando(true); setMensagem(''); movendo.limparErro(); }} className="md:w-auto">Cadastrar voluntário</BotaoPrincipal>
      </div>
      <Tabela
        legenda="Voluntários"
        linhas={lista}
        chave={(v) => v.id}
        vazio="Nenhum voluntário nesta casa de oração."
        colunas={[
          {
            titulo: 'Nome',
            celula: (v) => (
              <span className="flex flex-wrap items-center gap-2">
                {v.nome}
                {lideres.has(v.id) && <Etiqueta tipo="info" icone={Crown}>Líder</Etiqueta>}
                {v.controlaAlimentos && <Etiqueta tipo="sucesso" icone={Package}>Alimentos</Etiqueta>}
              </span>
            ),
          },
          { titulo: 'Idade', celula: (v) => (v.idade === null ? 'Não informada' : `${v.idade} anos`) },
          { titulo: 'Telefone', celula: (v) => v.telefone },
          { titulo: 'Casa de oração', celula: (v) => v.casaOracao },
          { titulo: 'Disponível', celula: (v) => v.disponibilidade, secundaria: true },
          { titulo: 'Carro', celula: (v) => (v.possuiCarro ? 'Sim' : 'Não'), secundaria: true },
          {
            titulo: 'Código',
            celula: (v) => (
              <button type="button" onClick={() => copiar(v.codigo, () => setMensagem('Código copiado.'))} aria-label={`Copiar código ${v.codigo} de ${v.nome}`}
                className="inline-flex min-h-toque items-center gap-2 rounded-botao border-2 border-primaria bg-cartao px-3 font-bold text-primaria">
                Copiar
                <Copy className="h-5 w-5" aria-hidden="true" />
              </button>
            ),
          },
          {
            titulo: 'Ação',
            semRotulo: true,
            celula: (v) => (
              <div className="flex flex-wrap gap-4">
                <button type="button" aria-label={`Editar cadastro de ${v.nome}`} onClick={() => { setEditando(v); setMensagem(''); movendo.limparErro(); }} className="inline-flex min-h-toque items-center gap-2 font-bold text-primaria underline">
                  <PencilSimple className="h-5 w-5" aria-hidden="true" />Editar
                </button>
                <button type="button" aria-label={`Mover ${v.nome} para Ver depois`} onClick={() => mover(v)} className="inline-flex min-h-toque items-center gap-2 text-left font-bold text-perigo underline">
                  <Clock className="h-5 w-5" aria-hidden="true" />Mover para Ver depois
                </button>
              </div>
            ),
          },
        ]}
      />
      {confirmacao}
    </>
  );
}

function NovoVoluntario({ inicial, aoFechar, aoSalvar }: { inicial?: Voluntario; aoFechar: () => void; aoSalvar: AoCodigo }) {
  const { acoes } = useAreaResponsavel();
  const { enviar, enviando, erro } = useEnvio();
  // Texto livre antigo ("sábado de manhã") não vira dia marcado: fica guardado até a pessoa escolher dias.
  const textoAntigo = inicial && !diasDe(inicial.disponibilidade) ? inicial.disponibilidade : '';
  const [d, setD] = useState({
    nome: inicial?.nome ?? '',
    telefone: formatarTelefone(inicial?.telefone ?? ''),
    dias: (inicial && diasDe(inicial.disponibilidade)) || ([] as string[]),
    casaOracao: inicial?.casaOracao ?? '',
    idade: inicial?.idade == null ? '' : String(inicial.idade),
    controlaAlimentos: inicial?.controlaAlimentos ?? false,
    possuiCarro: inicial?.possuiCarro ?? false,
  });
  const [erros, setErros] = useState<Record<string, string>>({});
  const atualizar = (parcial: Partial<typeof d>) => setD((atual) => ({ ...atual, ...parcial }));
  const alternarDia = (dia: string) => atualizar({ dias: d.dias.includes(dia) ? d.dias.filter((x) => x !== dia) : [...d.dias, dia] });

  const enviarForm = async (evento: FormEvent) => {
    evento.preventDefault();
    const idade = Number(d.idade);
    const novos: Record<string, string> = {};
    if (!d.nome.trim()) novos.nome = 'Escreva o nome.';
    if (!telefoneValido(d.telefone)) novos.telefone = ERRO_TELEFONE;
    if (d.dias.length === 0 && !textoAntigo) novos.dias = 'Escolha pelo menos um dia.';
    if (!d.casaOracao) novos.casaOracao = 'Escolha a casa de oração.';
    if (!Number.isInteger(idade) || idade < 14 || idade > 110) novos.idade = 'Digite uma idade entre 14 e 110.';
    setErros(novos);
    if (Object.keys(novos).length > 0) return;
    const nome = d.nome.trim();
    const dados = {
      nome, telefone: d.telefone, idade, casaOracao: d.casaOracao, disponibilidade: d.dias.length ? d.dias.join(', ') : textoAntigo,
      possuiCarro: d.possuiCarro, controlaAlimentos: d.controlaAlimentos,
    };
    let codigo = '';
    const ok = await enviar(async () => {
      if (inicial) await acoes.editarVoluntario(inicial.id, dados);
      else codigo = await acoes.cadastrarVoluntario(dados);
    });
    if (ok) aoSalvar({ nome, codigo });
  };

  return (
    <form onSubmit={enviarForm} noValidate aria-labelledby="t-novo" className="flex flex-col gap-5 rounded-cartao border-2 border-borda bg-cartao p-4 md:max-w-xl">
      <h2 id="t-novo" className="text-secao">{inicial ? 'Editar voluntário' : 'Novo voluntário'}</h2>
      <Campo id="nv-nome" rotulo="Nome" autoComplete="off" value={d.nome} onChange={(e) => atualizar({ nome: e.target.value })} erro={erros.nome} />
      <CampoTelefone id="nv-telefone" rotulo="Telefone" valor={d.telefone} aoMudar={(telefone) => atualizar({ telefone })} erro={erros.telefone} />
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-titulo">Disponibilidade</legend>
        {textoAntigo && <p className="text-corpo text-secundario">Hoje está: {textoAntigo}</p>}
        {DIAS.map((dia) => <BotaoEscolha key={dia} rotulo={dia} selecionado={d.dias.includes(dia)} onClick={() => alternarDia(dia)} />)}
        {erros.dias && <p role="alert" className="text-corpo font-bold text-perigo">{erros.dias}</p>}
      </fieldset>
      <CampoSelecao id="nv-casa" rotulo="Casa de oração" value={d.casaOracao} onChange={(e) => atualizar({ casaOracao: e.target.value })} erro={erros.casaOracao}>
        <option value="">Escolha</option>
        <OpcoesCasas atual={d.casaOracao} />
      </CampoSelecao>
      <Campo id="nv-idade" rotulo="Idade" type="number" inputMode="numeric" min={14} max={110} value={d.idade} onChange={(e) => atualizar({ idade: e.target.value })} erro={erros.idade} />
      <CaixaMarcar rotulo="Pode cadastrar alimentos pela área do voluntário" marcado={d.controlaAlimentos} aoMudar={() => atualizar({ controlaAlimentos: !d.controlaAlimentos })} />
      <CaixaMarcar rotulo="Possui carro" marcado={d.possuiCarro} aoMudar={() => atualizar({ possuiCarro: !d.possuiCarro })} />
      {erro && <Aviso tipo="perigo" icone={Warning}><p role="alert">{erro}</p></Aviso>}
      <div className="flex flex-col gap-2 sm:flex-row">
        <BotaoPrincipal type="submit" icone={Check} disabled={enviando}>{enviando ? 'Salvando…' : inicial ? 'Salvar' : 'Cadastrar'}</BotaoPrincipal>
        <BotaoPrincipal variante="secundario" icone={X} onClick={aoFechar}>Cancelar</BotaoPrincipal>
      </div>
    </form>
  );
}

function Presenca() {
  const { estado, acoes } = useAreaResponsavel();
  const { enviar, enviando } = useEnvio();
  const [falhou, setFalhou] = useState(false);
  const nome = (id: string) => estado.voluntarios.find((v) => v.id === id)?.nome ?? 'Não informado';
  const visitas = estado.visitas
    .filter((v) => v.status !== 'nao_feita')
    .sort((a, b) => `${b.data} ${b.hora}`.localeCompare(`${a.data} ${a.hora}`));

  // A caixa só muda quando o banco confirma (marcado vem do estado); na falha ela volta sozinha.
  const alternar = (visitaId: string, voluntarioId: string) => {
    setFalhou(false);
    void enviar(async () => {
      try {
        await acoes.alternarPresenca(visitaId, voluntarioId);
      } catch {
        setFalhou(true);
      }
    });
  };

  if (visitas.length === 0) return <p className="text-corpo text-secundario">Nenhuma visita para registrar presença.</p>;
  return (
    <>
      {falhou && <Aviso tipo="perigo" icone={Warning}><p role="alert">Não foi possível salvar a presença. Tente de novo.</p></Aviso>}
      <div className="grid gap-4 md:grid-cols-2">
        {visitas.map((visita) => {
          const grupo = estado.grupos.find((g) => g.id === visita.grupoId);
          const pessoa = estado.pessoas.find((p) => p.id === visita.pessoaId)?.nome ?? 'Pessoa não encontrada';
          return (
            <fieldset key={visita.id} className="flex flex-col gap-2 rounded-cartao border-2 border-borda bg-cartao p-4">
              <legend className="float-left mb-1 text-titulo">Visita a {pessoa}</legend>
              <p className="clear-left text-corpo text-secundario">{quandoVisita(visita.data, visita.hora)}. {grupo?.nome ?? 'Sem grupo'}</p>
              {(grupo?.voluntarioIds ?? []).map((id) => (
                <CaixaMarcar key={id} rotulo={nome(id)} marcado={(visita.presentes ?? []).includes(id)} desabilitado={enviando} aoMudar={() => alternar(visita.id, id)} />
              ))}
            </fieldset>
          );
        })}
      </div>
    </>
  );
}
