import { Check, PencilSimple, Trash, UserPlus, Warning, X } from '@/componentes/icones';
import { useState, type FormEvent } from 'react';
import { Aviso } from '@/componentes/Aviso';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { Campo, CampoTexto } from '@/componentes/Campo';
import { CampoTelefone } from '@/componentes/CampoTelefone';
import { useConfirmar } from '@/componentes/Confirmar';
import { Pagina } from '@/componentes/Pagina';
import { ABAS_PESSOAS, AbasSecao } from '@/componentes/AbasSecao';
import { Tabela } from '@/componentes/Tabela';
import { useAreaResponsavel } from '@/dados/responsavel/AreaResponsavel';
import type { Pessoa } from '@/dados/tipos';
import { formatarTelefone, telefoneValido } from '@/util/telefone';
import { useEnvio } from '@/util/useEnvio';

const VAZIO = { nome: '', telefone: '', endereco: '', situacao: '' };

export function Familias() {
  const { estado, acoes } = useAreaResponsavel();
  const [aberto, setAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  // Os campos são uma cópia feita ao abrir: uma recarga ao vivo não mexe no que está sendo digitado.
  const [dados, setDados] = useState(VAZIO);
  const [erros, setErros] = useState<Partial<typeof VAZIO>>({});
  const [mensagem, setMensagem] = useState('');
  const salvando = useEnvio();
  const removendo = useEnvio();
  const { pedir, elemento: confirmacao } = useConfirmar();

  const fechar = () => { setDados(VAZIO); setErros({}); setEditandoId(null); setAberto(false); salvando.limparErro(); };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    const novos: Partial<typeof VAZIO> = {};
    if (!dados.nome.trim()) novos.nome = 'Falta o nome completo.';
    if (!telefoneValido(dados.telefone)) novos.telefone = 'Telefone incompleto. Digite o DDD e o número.';
    if (!dados.endereco.trim()) novos.endereco = 'Falta o endereço.';
    if (!dados.situacao.trim()) novos.situacao = 'Conte a situação ou a necessidade da família.';
    setErros(novos);
    if (Object.keys(novos).length) return;
    const pessoa = { nome: dados.nome.trim(), telefone: dados.telefone, endereco: dados.endereco.trim(), situacao: dados.situacao.trim() };
    const ok = await salvando.enviar(() => (editandoId ? acoes.editarPessoa(editandoId, pessoa) : acoes.cadastrarPessoa(pessoa)));
    if (!ok) return;
    setMensagem(editandoId ? `Cadastro de ${pessoa.nome} atualizado.` : `${pessoa.nome} cadastrada.`);
    fechar();
  };

  const editar = (p: Pessoa) => {
    setDados({ nome: p.nome, telefone: formatarTelefone(p.telefone), endereco: p.endereco, situacao: p.situacao });
    setErros({});
    salvando.limparErro();
    removendo.limparErro();
    setEditandoId(p.id);
    setAberto(true);
    setMensagem('');
  };

  const remover = (p: Pessoa) => pedir({
    titulo: `Remover ${p.nome}?`,
    texto: 'As visitas dessa família também serão apagadas.',
    rotuloAcao: 'Remover família',
    icone: Trash,
    aoConfirmar: () => {
      setMensagem('');
      void removendo.enviar(async () => {
        await acoes.removerPessoa(p.id);
        setMensagem(`${p.nome} removida, junto com as visitas.`);
      });
    },
  });

  return (
    <Pagina titulo="Famílias cadastradas" largo>
      <AbasSecao rotulo="Pessoas" itens={ABAS_PESSOAS} />
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <p className="text-corpo text-secundario">{estado.pessoas.length} famílias cadastradas. Novas indicações aparecem em Pedidos.</p>
        {!aberto && <BotaoPrincipal variante="destaque" icone={UserPlus} onClick={() => { setAberto(true); setMensagem(''); removendo.limparErro(); }} className="md:w-auto">Adicionar família</BotaoPrincipal>}
      </div>
      <p role="status" aria-live="polite" className="text-corpo font-bold text-sucesso">{mensagem}</p>
      {removendo.erro && <Aviso tipo="perigo" icone={Warning}><p role="alert">{removendo.erro}</p></Aviso>}

      {aberto && (
        <form onSubmit={salvar} noValidate aria-label={editandoId ? 'Editar cadastro' : 'Novo cadastro'} className="flex flex-col gap-4 rounded-cartao border-2 border-borda bg-cartao p-4 md:max-w-xl">
          <h2 className="text-titulo">{editandoId ? 'Editar cadastro' : 'Novo cadastro'}</h2>
          <Campo id="nome" rotulo="Nome completo" autoComplete="off" autoFocus value={dados.nome} onChange={(e) => setDados({ ...dados, nome: e.target.value })} erro={erros.nome} />
          <CampoTelefone id="telefone" rotulo="Telefone ou WhatsApp" valor={dados.telefone} aoMudar={(v) => setDados({ ...dados, telefone: v })} erro={erros.telefone} />
          <Campo id="endereco" rotulo="Endereço" value={dados.endereco} onChange={(e) => setDados({ ...dados, endereco: e.target.value })} exemplo="Rua, número e bairro" erro={erros.endereco} />
          <CampoTexto id="situacao" rotulo="Situação ou necessidade" value={dados.situacao} onChange={(e) => setDados({ ...dados, situacao: e.target.value })} erro={erros.situacao} />
          {salvando.erro && <Aviso tipo="perigo" icone={Warning}><p role="alert">{salvando.erro}</p></Aviso>}
          <div className="flex flex-col gap-2 sm:flex-row">
            <BotaoPrincipal type="submit" icone={Check} disabled={salvando.enviando}>{salvando.enviando ? 'Salvando…' : editandoId ? 'Salvar' : 'Cadastrar'}</BotaoPrincipal>
            <BotaoPrincipal variante="secundario" icone={X} onClick={fechar}>Cancelar</BotaoPrincipal>
          </div>
        </form>
      )}

      <Tabela
        legenda="Famílias cadastradas"
        linhas={estado.pessoas}
        chave={(p) => p.id}
        colunas={[
          { titulo: 'Nome', celula: (p) => p.nome },
          { titulo: 'Telefone', celula: (p) => p.telefone },
          { titulo: 'Endereço', celula: (p) => p.endereco },
          { titulo: 'Situação', celula: (p) => p.situacao },
          {
            titulo: 'Ação',
            semRotulo: true,
            celula: (p) => (
              <div className="flex flex-wrap gap-4">
                <button type="button" aria-label={`Editar cadastro de ${p.nome}`} onClick={() => editar(p)} className="inline-flex min-h-toque items-center gap-2 font-bold text-primaria underline">
                  <PencilSimple className="h-5 w-5" aria-hidden="true" />Editar
                </button>
                <button type="button" aria-label={`Remover ${p.nome}`} onClick={() => remover(p)} className="inline-flex min-h-toque items-center gap-2 font-bold text-perigo underline">
                  <Trash className="h-5 w-5" aria-hidden="true" />Remover
                </button>
              </div>
            ),
          },
        ]}
      />
      {confirmacao}
    </Pagina>
  );
}
