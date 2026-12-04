import { CheckCircle, Plus, Trash, Warning, X } from '@/componentes/icones';
import { useState, type FormEvent } from 'react';
import { Aviso } from '@/componentes/Aviso';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { Campo, CampoSelecao } from '@/componentes/Campo';
import { useConfirmar } from '@/componentes/Confirmar';
import { Etiqueta } from '@/componentes/Etiqueta';
import { Pagina } from '@/componentes/Pagina';
import { ABAS_ESTOQUE, AbasSecao } from '@/componentes/AbasSecao';
import { Tabela } from '@/componentes/Tabela';
import { useAreaResponsavel } from '@/dados/responsavel/AreaResponsavel';
import { alimentoEmCesta, ESTOQUE_BAIXO } from '@/dados/responsavel/regras';
import type { Alimento } from '@/dados/tipos';
import { OpcoesCasas } from '@/telas/intranet/Voluntarios';
import { UNIDADES } from '@/telas/voluntario/NovoAlimento';
import { formatarDataNumerica } from '@/util/datas';
import { useEnvio } from '@/util/useEnvio';

const VAZIO = { nome: '', quantidade: '', unidade: '', casaOracao: '' };
// A coluna é integer: até 9 dígitos cabe sempre.
const INTEIRO = /^\d{1,9}$/;

export function AlimentosIntranet() {
  const { estado, acoes } = useAreaResponsavel();
  const [aberto, setAberto] = useState(false);
  const [dados, setDados] = useState(VAZIO);
  const [erros, setErros] = useState<Partial<Record<keyof typeof VAZIO, string>>>({});
  const [mensagem, setMensagem] = useState('');
  const [erroRemover, setErroRemover] = useState('');
  const salvando = useEnvio();
  const removendo = useEnvio();
  const { pedir, elemento: confirmacao } = useConfirmar();
  const lista = [...estado.alimentos].sort((a, b) => a.quantidade - b.quantidade);
  const mudar = (campo: keyof typeof VAZIO) => (e: { target: { value: string } }) => setDados((d) => ({ ...d, [campo]: e.target.value }));

  const fechar = () => { setDados(VAZIO); setErros({}); setAberto(false); salvando.limparErro(); };

  const adicionar = async (evento: FormEvent) => {
    evento.preventDefault();
    const texto = dados.quantidade.trim();
    const quantidade = Number(texto);
    const novos = {
      nome: dados.nome.trim() ? undefined : 'Escreva o nome do alimento.',
      quantidade: INTEIRO.test(texto) && quantidade > 0 ? undefined : 'Informe uma quantidade inteira maior que zero.',
      unidade: dados.unidade ? undefined : 'Escolha a unidade.',
      casaOracao: dados.casaOracao ? undefined : 'Escolha a casa de oração.',
    };
    setErros(novos);
    if (Object.values(novos).some(Boolean)) return;
    const nome = dados.nome.trim();
    const ok = await salvando.enviar(() => acoes.adicionarAlimento({ nome, quantidade, unidade: dados.unidade, casaOracao: dados.casaOracao }));
    if (!ok) return;
    setMensagem(`${nome} adicionado ao estoque.`);
    setErroRemover('');
    fechar();
  };

  const remover = (a: Alimento) => {
    setMensagem('');
    removendo.limparErro();
    if (alimentoEmCesta(estado, a.id)) {
      setErroRemover(`${a.nome} está em uma cesta e não pode ser removido. Tire o ${a.nome} das cestas antes.`);
      return;
    }
    setErroRemover('');
    pedir({
      titulo: `Remover ${a.nome} do estoque?`,
      texto: 'O alimento sai da lista do estoque.',
      rotuloAcao: 'Remover alimento',
      icone: Trash,
      aoConfirmar: () => {
        void removendo.enviar(async () => {
          await acoes.removerAlimento(a.id);
          setMensagem(`${a.nome} removido do estoque.`);
        });
      },
    });
  };

  return (
    <Pagina titulo="Alimentos e estoque" largo>
      <AbasSecao rotulo="Estoque" itens={ABAS_ESTOQUE} />
      {/* Lista primeiro: no celular o formulário fechado não empurra o estoque para baixo. */}
      {aberto ? (
        <form onSubmit={adicionar} noValidate aria-labelledby="t-novo-alimento" className="flex flex-col gap-4 rounded-cartao border-2 border-borda bg-cartao p-4">
          <h2 id="t-novo-alimento" className="text-secao">Novo alimento</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Campo id="alimento-nome" rotulo="Alimento" exemplo="Ex: Arroz" autoFocus value={dados.nome} onChange={mudar('nome')} erro={erros.nome} />
            {/* Texto com teclado numérico: type="number" aceita 2,5 e põe setinhas que mudam o valor sem querer. */}
            <Campo id="alimento-quantidade" rotulo="Quantidade" inputMode="numeric" value={dados.quantidade} onChange={mudar('quantidade')} erro={erros.quantidade} />
            <CampoSelecao id="alimento-unidade" rotulo="Unidade" value={dados.unidade} onChange={mudar('unidade')} erro={erros.unidade}>
              <option value="">Escolha</option>
              {UNIDADES.map((u) => <option key={u} value={u}>{u}</option>)}
            </CampoSelecao>
            <CampoSelecao id="alimento-casa" rotulo="Casa de oração" value={dados.casaOracao} onChange={mudar('casaOracao')} erro={erros.casaOracao}>
              <option value="">Escolha</option>
              <OpcoesCasas />
            </CampoSelecao>
          </div>
          {salvando.erro && <Aviso tipo="perigo" icone={Warning}><p role="alert">{salvando.erro}</p></Aviso>}
          <div className="flex flex-col gap-2 sm:flex-row">
            <BotaoPrincipal type="submit" variante="destaque" icone={Plus} disabled={salvando.enviando} className="sm:w-auto">{salvando.enviando ? 'Salvando…' : 'Salvar alimento'}</BotaoPrincipal>
            <BotaoPrincipal variante="secundario" icone={X} onClick={fechar} className="sm:w-auto">Cancelar</BotaoPrincipal>
          </div>
        </form>
      ) : (
        <BotaoPrincipal variante="destaque" icone={Plus} onClick={() => { setAberto(true); setMensagem(''); }} className="md:w-auto md:self-start">Adicionar alimento</BotaoPrincipal>
      )}
      <p role="status" aria-live="polite" className="text-corpo font-bold text-sucesso">{mensagem}</p>
      {(erroRemover || removendo.erro) && <Aviso tipo="perigo" icone={Warning}><p role="alert">{erroRemover || removendo.erro}</p></Aviso>}
      <Tabela
        legenda="Estoque de alimentos"
        linhas={lista}
        chave={(a) => a.id}
        colunas={[
          { titulo: 'Alimento', celula: (a) => a.nome },
          { titulo: 'Quantidade', celula: (a) => `${a.quantidade} ${a.unidade}` },
          { titulo: 'Casa de oração', celula: (a) => a.casaOracao, secundaria: true },
          { titulo: 'Entrada', celula: (a) => (a.entrada ? formatarDataNumerica(a.entrada) : 'Sem data'), secundaria: true },
          { titulo: 'Cadastrado por', celula: (a) => a.cadastradoPor || 'Responsável', secundaria: true },
          {
            titulo: 'Estoque',
            celula: (a) =>
              a.quantidade < ESTOQUE_BAIXO ? <Etiqueta tipo="alerta" icone={Warning}>Acabando</Etiqueta> : <Etiqueta tipo="sucesso" icone={CheckCircle}>Ok</Etiqueta>,
          },
          {
            titulo: 'Ação',
            semRotulo: true,
            celula: (a) => (
              <button type="button" aria-label={`Remover ${a.nome}`} onClick={() => remover(a)} className="inline-flex min-h-toque items-center gap-2 font-bold text-perigo underline">
                <Trash className="h-5 w-5" aria-hidden="true" />Remover
              </button>
            ),
          },
        ]}
      />
      {confirmacao}
    </Pagina>
  );
}
