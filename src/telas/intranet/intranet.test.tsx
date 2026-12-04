import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { supabase } from '@/integrations/supabase/client';
import { emitirAuth, tabelasResponsavel } from '@/test/area-responsavel';
import { ERRO_REDE } from '@/dados/responsavel/erros';
import { renderRota } from '@/test/render';
import { hojeISO } from '@/util/datas';

const rpc = vi.mocked(supabase.rpc) as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => { sessionStorage.clear(); rpc.mockReset(); rpc.mockResolvedValue({ data: null, error: null }); });

describe('Cestas do responsável', () => {
  it('o + de Arroz chama definir_item_cesta com quantidade 3', async () => {
    renderRota('/app/cestas', { responsavel: tabelasResponsavel() });
    const cartao = await screen.findByRole('region', { name: 'Cesta de Dona Maria' });
    await userEvent.click(within(cartao).getByRole('button', { name: 'Pôr mais 1 kg de Arroz' }));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('definir_item_cesta', { p_visita_id: 'vis-hoje', p_alimento_id: 'arroz', p_quantidade: 3 }));
  });
  it('o erro "Disponível para reserva" vira a frase do estoque e o campo volta para o valor salvo', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Estoque insuficiente. Disponível para reserva: 1' } });
    renderRota('/app/cestas', { responsavel: tabelasResponsavel() });
    const cartao = await screen.findByRole('region', { name: 'Cesta de Dona Maria' });
    await userEvent.click(within(cartao).getByRole('button', { name: 'Pôr mais 1 kg de Arroz' }));
    expect(await within(cartao).findByRole('alert')).toHaveTextContent('Só tem 1 kg de Arroz livre.');
    expect(within(cartao).getByLabelText('Quantidade de Arroz')).toHaveValue(2);
  });
  it('outro erro usa a frase do app e mantém o campo', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Failed to fetch' } });
    renderRota('/app/cestas', { responsavel: tabelasResponsavel() });
    const cartao = await screen.findByRole('region', { name: 'Cesta de Dona Maria' });
    await userEvent.click(within(cartao).getByRole('button', { name: 'Pôr mais 1 kg de Arroz' }));
    expect(await within(cartao).findByRole('alert')).toHaveTextContent('Não foi possível salvar. Confira a internet e tente de novo.');
    expect(within(cartao).getByLabelText('Quantidade de Arroz')).toHaveValue(2);
  });
  it('enquanto a chamada não volta, os botões e o campo do cartão ficam desabilitados', async () => {
    let soltar: (v: unknown) => void = () => {};
    rpc.mockImplementation(() => new Promise((ok) => { soltar = ok; }));
    renderRota('/app/cestas', { responsavel: tabelasResponsavel() });
    const cartao = await screen.findByRole('region', { name: 'Cesta de Dona Maria' });
    await userEvent.click(within(cartao).getByRole('button', { name: 'Pôr mais 1 kg de Arroz' }));
    expect(within(cartao).getByLabelText('Quantidade de Arroz')).toBeDisabled();
    expect(within(cartao).getByRole('button', { name: 'Tirar 1 kg de Arroz' })).toBeDisabled();
    expect(within(cartao).getByRole('button', { name: 'Pôr mais 1 kg de Arroz' })).toBeDisabled();
    soltar({ data: null, error: null });
    await waitFor(() => expect(within(cartao).getByLabelText('Quantidade de Arroz')).toBeEnabled());
  });
  it('digitar 10 com o servidor lento salva uma vez, com 10, ao sair do campo', async () => {
    let soltar: (v: unknown) => void = () => {};
    rpc.mockImplementation(() => new Promise((ok) => { soltar = ok; }));
    renderRota('/app/cestas', { responsavel: tabelasResponsavel() });
    const cartao = await screen.findByRole('region', { name: 'Cesta de Dona Maria' });
    const campo = within(cartao).getByLabelText('Quantidade de Arroz');
    await userEvent.clear(campo);
    await userEvent.type(campo, '10');
    expect(rpc).not.toHaveBeenCalledWith('definir_item_cesta', expect.anything());
    await userEvent.tab();
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('definir_item_cesta', { p_visita_id: 'vis-hoje', p_alimento_id: 'arroz', p_quantidade: 10 }));
    expect(rpc.mock.calls.filter((c) => c[0] === 'definir_item_cesta')).toHaveLength(1);
    await act(async () => { soltar({ data: null, error: null }); });
  });
  it('Enter confirma o número digitado', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    renderRota('/app/cestas', { responsavel: tabelasResponsavel() });
    const cartao = await screen.findByRole('region', { name: 'Cesta de Dona Maria' });
    const campo = within(cartao).getByLabelText('Quantidade de Arroz');
    await userEvent.clear(campo);
    await userEvent.type(campo, '1{Enter}');
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('definir_item_cesta', { p_visita_id: 'vis-hoje', p_alimento_id: 'arroz', p_quantidade: 1 }));
  });
  it('a visita sem dia aparece com Sem dia marcado', async () => {
    renderRota('/app/cestas', { responsavel: tabelasResponsavel() });
    const cartao = await screen.findByRole('region', { name: 'Cesta de Seu João' });
    expect(within(cartao).getByText('Sem dia marcado')).toBeInTheDocument();
  });
  it('?visita=vis-hoje mostra só aquele cartão', async () => {
    renderRota('/app/cestas?visita=vis-hoje', { responsavel: tabelasResponsavel() });
    expect(await screen.findByRole('region', { name: 'Cesta de Dona Maria' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Cesta de Seu João' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver todas as cestas' })).toBeInTheDocument();
  });
});

describe('Registro pela intranet', () => {
  const ok = { data: null, error: null };
  const chamadasDe = (nome: string) => rpc.mock.calls.filter((c) => c[0] === nome);
  const preencher = async (relato: string, oracao = '') => {
    await userEvent.click(await screen.findByRole('button', { name: 'A visita aconteceu' }));
    await userEvent.type(screen.getByLabelText('Como foi'), relato);
    if (oracao) await userEvent.type(screen.getByLabelText('Pedido de oração'), oracao);
    await userEvent.click(screen.getByRole('button', { name: 'Cesta entregue' }));
  };

  it('registrar "A visita aconteceu" chama finalizar_visita com data, relato, oração e cesta', async () => {
    rpc.mockResolvedValue(ok);
    renderRota('/app/registros/vis-hoje', { responsavel: tabelasResponsavel() });
    await preencher('Foi bem', 'Saúde');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('finalizar_visita', {
      p_visita_id: 'vis-hoje', p_data_visita: hojeISO(), p_observacoes: 'Foi bem', p_pedido_oracao: 'Saúde', p_cesta_entregue: true,
    }));
    expect(await screen.findByRole('heading', { name: 'Registros de visitas' })).toBeInTheDocument();
    expect(screen.getByText('Registro de Dona Maria salvo.')).toBeInTheDocument();
  });
  it('visita sem dia também abre o formulário', async () => {
    renderRota('/app/registros/vis-semdia', { responsavel: tabelasResponsavel() });
    expect(await screen.findByText('Sem dia marcado')).toBeInTheDocument();
  });
  it('"A visita não aconteceu" chama marcar_visita_nao_realizada com o motivo', async () => {
    rpc.mockResolvedValue(ok);
    renderRota('/app/registros/vis-hoje', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'A visita não aconteceu' }));
    await userEvent.type(screen.getByLabelText('Motivo'), 'Ninguém em casa');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('marcar_visita_nao_realizada', { p_visita_id: 'vis-hoje', p_motivo: 'Ninguém em casa' }));
  });
  it('estoque insuficiente mostra a frase e mantém relato e oração', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Estoque insuficiente para concluir a visita' } });
    renderRota('/app/registros/vis-hoje', { responsavel: tabelasResponsavel() });
    await preencher('Foi bem', 'Saúde');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('Falta alimento no estoque para esta cesta. Tire itens da cesta ou marque que a cesta não foi entregue.');
    expect(screen.getByLabelText('Como foi')).toHaveValue('Foi bem');
    expect(screen.getByLabelText('Pedido de oração')).toHaveValue('Saúde');
  });
  it('falha de rede mantém tudo e o segundo clique tenta de novo', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { message: 'Failed to fetch' } }).mockResolvedValue(ok);
    renderRota('/app/registros/vis-hoje', { responsavel: tabelasResponsavel() });
    await preencher('Foi bem');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(ERRO_REDE);
    expect(screen.getByLabelText('Como foi')).toHaveValue('Foi bem');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    await waitFor(() => expect(chamadasDe('finalizar_visita')).toHaveLength(2));
    expect(await screen.findByRole('heading', { name: 'Registros de visitas' })).toBeInTheDocument();
  });
  it('toque duplo chama a RPC uma vez e o botão mostra Salvando', async () => {
    let soltar: (v: unknown) => void = () => {};
    rpc.mockImplementation(() => new Promise((r) => { soltar = r; }));
    renderRota('/app/registros/vis-hoje', { responsavel: tabelasResponsavel() });
    await preencher('Foi bem');
    const botao = screen.getByRole('button', { name: 'Salvar registro' });
    fireEvent.click(botao);
    fireEvent.click(botao);
    expect(await screen.findByRole('button', { name: /Salvando/ })).toBeDisabled();
    expect(chamadasDe('finalizar_visita')).toHaveLength(1);
    await act(async () => { soltar(ok); });
  });
  it('editar a visita feita atualiza visitas sem cesta_entregue e sem RPC', async () => {
    rpc.mockResolvedValue(ok);
    const { banco } = renderRota('/app/registros/vis-feita', { responsavel: tabelasResponsavel() });
    expect(await screen.findByText('Cesta entregue: Sim')).toBeInTheDocument();
    expect(screen.getByText('Para mudar a cesta, use Desfazer registro na lista.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cesta não entregue' })).not.toBeInTheDocument();
    const relato = screen.getByLabelText('Como foi');
    await userEvent.clear(relato);
    await userEvent.type(relato, 'Melhorou');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    await waitFor(() => expect(banco!.chamadas.some((c) => c.tabela === 'visitas' && c.acao === 'update')).toBe(true));
    const upd = banco!.chamadas.find((c) => c.tabela === 'visitas' && c.acao === 'update')!;
    expect(upd.valores).toEqual({ observacoes: 'Melhorou', pedido_oracao: 'Saúde', data_visita: '2026-11-20' });
    expect(upd.valores).not.toHaveProperty('cesta_entregue');
    expect(chamadasDe('reabrir_visita')).toHaveLength(0);
    expect(chamadasDe('finalizar_visita')).toHaveLength(0);
  });
  it('editar um registro feito sem data deixa o dia em branco e pede para escolher', async () => {
    const t = tabelasResponsavel();
    t.visitas!.find((v) => v.id === 'vis-feita')!.data_visita = null;
    renderRota('/app/registros/vis-feita', { responsavel: t });
    expect(await screen.findByLabelText('Dia da visita')).toHaveValue('');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    expect(await screen.findByText('Escolha o dia da visita.')).toBeInTheDocument();
  });
  it('digitar no registro e o Supabase renovar o token não apaga o texto', async () => {
    renderRota('/app/registros/vis-hoje', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'A visita aconteceu' }));
    const campo = screen.getByLabelText('Como foi');
    await userEvent.type(campo, 'Meio escrito');
    await emitirAuth('TOKEN_REFRESHED', { access_token: 't2', user: { id: 'u1', email: 'cibele@igreja.org' } }, true);
    // Mesmo elemento: a tela não foi desmontada e remontada no meio.
    expect(screen.getByLabelText('Como foi')).toBe(campo);
    expect(campo).toHaveValue('Meio escrito');
  });
  it('visita não feita mostra o aviso falando de Desfazer registro', async () => {
    renderRota('/app/registros/vis-naofeita', { responsavel: tabelasResponsavel() });
    expect(await screen.findByText(/Desfazer registro/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Salvar registro' })).not.toBeInTheDocument();
  });
  it('visita registrada por outra pessoa volta para a lista com a mensagem', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Visita já foi concluída' } });
    renderRota('/app/registros/vis-hoje', { responsavel: tabelasResponsavel() });
    await preencher('Foi bem');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    expect(await screen.findByRole('heading', { name: 'Registros de visitas' })).toBeInTheDocument();
    expect(screen.getByText('Essa visita mudou enquanto você mexia.')).toBeInTheDocument();
  });
  it('registro desfeito por outra pessoa na edição volta para a lista com a mensagem', async () => {
    const t = tabelasResponsavel();
    renderRota('/app/registros/vis-feita', { responsavel: t });
    await screen.findByText('Cesta entregue: Sim');
    t.visitas!.find((v) => v.id === 'vis-feita')!.realizada = false;
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    expect(await screen.findByRole('heading', { name: 'Registros de visitas' })).toBeInTheDocument();
    expect(screen.getByText('Essa visita mudou enquanto você mexia.')).toBeInTheDocument();
  });
  it('o dia da visita não aceita data futura', async () => {
    renderRota('/app/registros/vis-hoje', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'A visita aconteceu' }));
    expect(screen.getByLabelText('Dia da visita')).toHaveAttribute('max', hojeISO());
  });
  it('não realizada em visita que mudou volta para a lista com a mensagem', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Visita não encontrada' } });
    renderRota('/app/registros/vis-hoje', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'A visita não aconteceu' }));
    await userEvent.type(screen.getByLabelText('Motivo'), 'Ninguém em casa');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    expect(await screen.findByRole('heading', { name: 'Registros de visitas' })).toBeInTheDocument();
    expect(screen.getByText('Essa visita mudou enquanto você mexia.')).toBeInTheDocument();
  });
});

const chamadasDoBanco = (banco: { chamadas: { tabela: string; acao: string; valores?: unknown; filtros: [string, unknown][] }[] } | undefined, tabela: string, acao: string) =>
  (banco?.chamadas ?? []).filter((c) => c.tabela === tabela && c.acao === acao);

describe('Famílias do responsável', () => {
  const abrirCadastro = async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Adicionar família' }));
    await userEvent.type(screen.getByLabelText('Nome completo'), 'Dona Rita');
    await userEvent.type(screen.getByLabelText('Telefone ou WhatsApp'), '19999991234');
    await userEvent.type(screen.getByLabelText('Endereço'), 'Rua F, 5');
    await userEvent.type(screen.getByLabelText('Situação ou necessidade'), 'Sem renda');
  };

  it('a lista mostra o endereço e não tem bairro', async () => {
    renderRota('/app/familias', { responsavel: tabelasResponsavel() });
    const tabela = await screen.findByRole('table', { name: 'Famílias cadastradas' });
    expect(within(tabela).getByRole('columnheader', { name: 'Endereço' })).toBeInTheDocument();
    expect(within(tabela).getByText('Rua A, 10')).toBeInTheDocument();
    expect(within(tabela).queryByRole('columnheader', { name: 'Bairro' })).not.toBeInTheDocument();
  });
  it('cadastrar grava a situação em observacoes', async () => {
    const { banco } = renderRota('/app/familias', { responsavel: tabelasResponsavel() });
    await abrirCadastro();
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar' }));
    await waitFor(() => expect(chamadasDoBanco(banco, 'pessoas', 'insert')).toHaveLength(1));
    expect(chamadasDoBanco(banco, 'pessoas', 'insert')[0].valores).toMatchObject({ nome: 'Dona Rita', endereco: 'Rua F, 5', observacoes: 'Sem renda' });
    expect(await screen.findByText('Dona Rita cadastrada.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Nome completo')).not.toBeInTheDocument();
  });
  it('falha de rede no cadastro mantém os quatro campos e avisa', async () => {
    const { banco } = renderRota('/app/familias', { responsavel: tabelasResponsavel() });
    banco!.falharNa('pessoas', 'insert', 'Failed to fetch');
    await abrirCadastro();
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(ERRO_REDE);
    expect(screen.getByLabelText('Nome completo')).toHaveValue('Dona Rita');
    expect(screen.getByLabelText('Telefone ou WhatsApp')).toHaveValue('(19) 99999-1234');
    expect(screen.getByLabelText('Endereço')).toHaveValue('Rua F, 5');
    expect(screen.getByLabelText('Situação ou necessidade')).toHaveValue('Sem renda');
  });
  it('uma recarga ao vivo atualiza a tabela e não mexe no formulário de edição', async () => {
    const t = tabelasResponsavel();
    renderRota('/app/familias', { responsavel: t });
    await userEvent.click(await screen.findByRole('button', { name: 'Editar cadastro de Dona Maria' }));
    await userEvent.type(screen.getByLabelText('Situação ou necessidade'), ' e sem remédio');
    const canal = vi.mocked(supabase.channel).mock.results.at(-1)!.value;
    const avisar = canal.on.mock.calls[0][2] as () => void;
    t.pessoas!.push({ ...t.pessoas![0], id: 'nova', nome: 'Ana Nova' });
    t.pessoas![0].observacoes = 'Outra pessoa mudou';
    vi.useFakeTimers();
    act(() => { avisar(); vi.advanceTimersByTime(250); });
    vi.useRealTimers();
    expect(await screen.findByRole('cell', { name: /Ana Nova/ })).toBeInTheDocument();
    expect(screen.getByLabelText('Situação ou necessidade')).toHaveValue('Acamada e sem remédio');
    expect(screen.getByRole('form', { name: 'Editar cadastro' })).toBeInTheDocument();
  });
});

describe('Voluntários do responsável', () => {
  const linha = async (nome: string) => within(await screen.findByRole('table', { name: 'Voluntários' })).getByRole('row', { name: new RegExp(nome) });

  it('Carla mostra Não informada e a etiqueta Alimentos; Ana mostra Líder', async () => {
    renderRota('/app/voluntarios', { responsavel: tabelasResponsavel() });
    const carla = await linha('Carla');
    expect(within(carla).getByText('Não informada')).toBeInTheDocument();
    expect(within(carla).getByText('Alimentos')).toBeInTheDocument();
    expect(within(carla).queryByText('Líder')).not.toBeInTheDocument();
    const ana = await linha('Ana');
    expect(within(ana).getByText('Líder')).toBeInTheDocument();
    expect(within(ana).getByText('30 anos')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copiar código ABCDEFGH23 de Ana' })).toBeInTheDocument();
  });
  it('Copiar na lista avisa "Código copiado." só quando a cópia deu certo', async () => {
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('negado'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    renderRota('/app/voluntarios', { responsavel: tabelasResponsavel() });
    const botao = await screen.findByRole('button', { name: 'Copiar código ABCDEFGH23 de Ana' });
    await userEvent.click(botao);
    expect(await screen.findByText('Código copiado.')).toHaveAttribute('role', 'status');
    expect(writeText).toHaveBeenCalledWith('ABCDEFGH23');
  });
  it('editar a Carla mostra o texto antigo e salvar com idade 40 mantém a disponibilidade', async () => {
    const { banco } = renderRota('/app/voluntarios', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'Editar cadastro de Carla' }));
    expect(screen.getByText('Hoje está: sábado de manhã')).toBeInTheDocument();
    expect(screen.queryByLabelText('Código')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText('Digite uma idade entre 14 e 110.')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Idade'), '40');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(chamadasDoBanco(banco, 'voluntarios', 'update')).toHaveLength(1));
    const { valores } = chamadasDoBanco(banco, 'voluntarios', 'update')[0];
    expect(valores).toMatchObject({ disponibilidade: 'sábado de manhã', idade: 40 });
    expect(valores).not.toHaveProperty('codigo');
  });
  it('marcar Domingo troca o texto antigo', async () => {
    const { banco } = renderRota('/app/voluntarios', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'Editar cadastro de Carla' }));
    await userEvent.click(screen.getByRole('button', { name: 'Domingo' }));
    await userEvent.type(screen.getByLabelText('Idade'), '40');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(chamadasDoBanco(banco, 'voluntarios', 'update')).toHaveLength(1));
    expect(chamadasDoBanco(banco, 'voluntarios', 'update')[0].valores).toMatchObject({ disponibilidade: 'Domingo' });
  });
  it('cadastrar mostra o código gerado e grava com ele', async () => {
    const { banco } = renderRota('/app/voluntarios', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'Cadastrar voluntário' }));
    expect(screen.queryByLabelText('Código')).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Nome'), 'Teresa Lima');
    await userEvent.type(screen.getByLabelText('Telefone'), '19999998888');
    await userEvent.click(screen.getByRole('button', { name: 'Sábado' }));
    await userEvent.selectOptions(screen.getByLabelText('Casa de oração'), 'Mostardas');
    await userEvent.type(screen.getByLabelText('Idade'), '40');
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar' }));
    const codigo = await screen.findByTestId('codigo-gerado');
    expect(codigo).toHaveTextContent(/^\S{10}$/);
    expect(screen.getByRole('heading', { name: 'Código de Teresa Lima' })).toBeInTheDocument();
    expect(chamadasDoBanco(banco, 'voluntarios', 'insert')[0].valores).toMatchObject({ nome: 'Teresa Lima', codigo: codigo.textContent, disponibilidade: 'Sábado' });
  });
  it('falha de rede no cadastro mantém o formulário preenchido', async () => {
    const { banco } = renderRota('/app/voluntarios', { responsavel: tabelasResponsavel() });
    banco!.falharNa('voluntarios', 'insert', 'Failed to fetch');
    await userEvent.click(await screen.findByRole('button', { name: 'Cadastrar voluntário' }));
    await userEvent.type(screen.getByLabelText('Nome'), 'Teresa Lima');
    await userEvent.type(screen.getByLabelText('Telefone'), '19999998888');
    await userEvent.click(screen.getByRole('button', { name: 'Sábado' }));
    await userEvent.selectOptions(screen.getByLabelText('Casa de oração'), 'Mostardas');
    await userEvent.type(screen.getByLabelText('Idade'), '40');
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(ERRO_REDE);
    expect(screen.getByLabelText('Nome')).toHaveValue('Teresa Lima');
    expect(screen.getByRole('button', { name: 'Sábado' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Idade')).toHaveValue(40);
  });
  it('mover para Ver depois confirma e chama mover_voluntario_para_analise', async () => {
    renderRota('/app/voluntarios', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'Mover Carla para Ver depois' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Mover para Ver depois' }));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('mover_voluntario_para_analise', { p_id: 'carla' }));
  });

  describe('aba Presença', () => {
    const abrir = async () => {
      const r = renderRota('/app/voluntarios', { responsavel: tabelasResponsavel() });
      await userEvent.click(await screen.findByRole('button', { name: 'Presença' }));
      return { banco: r.banco!, visita: await screen.findByRole('group', { name: 'Visita a Família Lima' }) };
    };

    it('marcar o Bruno insere em visita_presencas e desmarcar a Ana apaga', async () => {
      const { banco, visita } = await abrir();
      await userEvent.click(within(visita).getByLabelText('Bruno'));
      await waitFor(() => expect(chamadasDoBanco(banco, 'visita_presencas', 'insert')).toHaveLength(1));
      expect(chamadasDoBanco(banco, 'visita_presencas', 'insert')[0].valores).toEqual({ visita_id: 'vis-feita', voluntario_id: 'bruno' });
      await waitFor(() => expect(within(visita).getByLabelText('Bruno')).toBeChecked());
      await userEvent.click(within(visita).getByLabelText('Ana'));
      await waitFor(() => expect(chamadasDoBanco(banco, 'visita_presencas', 'delete')).toHaveLength(1));
      expect(chamadasDoBanco(banco, 'visita_presencas', 'delete')[0].filtros).toEqual([['visita_id', 'vis-feita'], ['voluntario_id', 'ana']]);
      await waitFor(() => expect(within(visita).getByLabelText('Ana')).not.toBeChecked());
    });
    it('a caixa fica desabilitada até voltar', async () => {
      const { visita } = await abrir();
      const original = vi.mocked(supabase.from).getMockImplementation()!;
      let soltar: () => void = () => {};
      vi.mocked(supabase.from).mockImplementation(((t: string) => {
        const q = original(t) as { insert: (v: unknown) => PromiseLike<unknown> };
        if (t !== 'visita_presencas') return q;
        return { ...q, insert: (v: unknown) => { const r = q.insert(v); return { then: (ok: (x: unknown) => unknown) => new Promise((res) => { soltar = () => res(r); }).then(ok) }; } };
      }) as never);
      await userEvent.click(within(visita).getByLabelText('Bruno'));
      expect(within(visita).getByLabelText('Bruno')).toBeDisabled();
      soltar();
      await waitFor(() => expect(within(visita).getByLabelText('Bruno')).toBeEnabled());
    });
    it('na falha mostra a frase e a marcação volta', async () => {
      const { banco, visita } = await abrir();
      banco.falharNa('visita_presencas', 'insert', 'Failed to fetch');
      await userEvent.click(within(visita).getByLabelText('Bruno'));
      expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível salvar a presença. Tente de novo.');
      expect(within(visita).getByLabelText('Bruno')).not.toBeChecked();
      expect(within(visita).getByLabelText('Bruno')).toBeEnabled();
    });
    it('não tem mais a aba por data de evento', async () => {
      await abrir();
      expect(screen.queryByText(/26\/09|27\/09/)).not.toBeInTheDocument();
    });
  });
});

describe('Grupos do responsável', () => {
  it('um grupo só com a Carla fica em Outros horários', async () => {
    const t = tabelasResponsavel();
    t.grupos!.push({ id: 'g2', nome: 'Grupo Carla', lider_id: 'carla', created_at: '2026-11-01T10:00:00+00:00' });
    t.grupo_voluntarios!.push({ id: 'gv3', grupo_id: 'g2', voluntario_id: 'carla' });
    renderRota('/app/grupos', { responsavel: t });
    const bloco = await screen.findByRole('group', { name: 'Outros horários' });
    expect(within(bloco).getByRole('article', { name: 'Grupo Carla' })).toBeInTheDocument();
    expect(within(screen.getByRole('group', { name: 'Sábado' })).getByRole('article', { name: 'Grupo 1' })).toBeInTheDocument();
  });
  it('no formulário a Carla fica em Outros horários e criar chama salvar_grupo', async () => {
    renderRota('/app/grupos', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'Adicionar grupo' }));
    const formulario = screen.getByRole('form', { name: 'Novo grupo' });
    expect(within(formulario).getByRole('heading', { name: 'Outros horários' })).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Nome do grupo'), 'Grupo Fé');
    await userEvent.click(within(formulario).getByLabelText('Ana'));
    await userEvent.click(within(formulario).getByLabelText('Bruno'));
    await userEvent.selectOptions(screen.getByLabelText('Líder do grupo'), 'Bruno');
    await userEvent.click(screen.getByRole('button', { name: 'Criar grupo' }));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('salvar_grupo', expect.objectContaining({ p_nome: 'Grupo Fé', p_lider_id: 'bruno', p_voluntario_ids: ['ana', 'bruno'] })));
    expect(await screen.findByText('Grupo Fé criado, com Bruno como líder.')).toBeInTheDocument();
  });
  it('falha ao criar mantém o formulário com os dados', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Failed to fetch' } });
    renderRota('/app/grupos', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'Adicionar grupo' }));
    await userEvent.type(screen.getByLabelText('Nome do grupo'), 'Grupo Fé');
    await userEvent.click(screen.getByLabelText('Ana'));
    await userEvent.selectOptions(screen.getByLabelText('Líder do grupo'), 'Ana');
    await userEvent.click(screen.getByRole('button', { name: 'Criar grupo' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(ERRO_REDE);
    expect(screen.getByLabelText('Nome do grupo')).toHaveValue('Grupo Fé');
    expect(screen.getByLabelText('Ana')).toBeChecked();
  });
  it('trocar líder chama salvar_grupo com os mesmos membros', async () => {
    renderRota('/app/grupos', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'Trocar líder do Grupo 1' }));
    await userEvent.selectOptions(screen.getByLabelText('Líder do Grupo 1'), 'Bruno');
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('salvar_grupo', { p_id: 'g1', p_nome: 'Grupo 1', p_lider_id: 'bruno', p_voluntario_ids: ['ana', 'bruno'] }));
    expect(await screen.findByText('Bruno é líder do Grupo 1.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Trocar líder do Grupo 1' })).toHaveFocus());
  });
  it('remover o Grupo 1 avisa das visitas e não apaga nada', async () => {
    const { banco } = renderRota('/app/grupos', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'Remover Grupo 1' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Grupo 1 tem visitas e não pode ser removido. Remova as visitas marcadas antes; visitas registradas guardam o histórico do grupo.');
    expect(screen.queryByRole('button', { name: 'Remover grupo' })).not.toBeInTheDocument();
    expect(chamadasDoBanco(banco, 'grupos', 'delete')).toHaveLength(0);
  });
  it('grupo sem visitas é removido depois da confirmação', async () => {
    const { banco } = renderRota('/app/grupos', { responsavel: tabelasResponsavel({ visitas: [] }) });
    await userEvent.click(await screen.findByRole('button', { name: 'Remover Grupo 1' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Remover grupo' }));
    await waitFor(() => expect(chamadasDoBanco(banco, 'grupos', 'delete')).toHaveLength(1));
    expect(await screen.findByText('Grupo 1 removido.')).toBeInTheDocument();
  });
});

describe('Alimentos do responsável', () => {
  const abrir = async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Adicionar alimento' }));
    await userEvent.type(screen.getByLabelText('Alimento'), 'Macarrão');
    await userEvent.selectOptions(screen.getByLabelText('Unidade'), 'pacote');
    await userEvent.selectOptions(screen.getByLabelText('Casa de oração'), 'Amparo - Centro');
  };

  it('quantidade 2,5 mostra o erro de inteiro e não grava', async () => {
    const { banco } = renderRota('/app/alimentos', { responsavel: tabelasResponsavel() });
    await abrir();
    await userEvent.type(screen.getByLabelText('Quantidade'), '2,5');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alimento' }));
    expect(await screen.findByText('Informe uma quantidade inteira maior que zero.')).toBeInTheDocument();
    expect(chamadasDoBanco(banco, 'alimentos', 'insert')).toHaveLength(0);
  });
  it('adicionar grava nome, quantidade, unidade, casa e a data de hoje', async () => {
    const { banco } = renderRota('/app/alimentos', { responsavel: tabelasResponsavel() });
    await abrir();
    await userEvent.type(screen.getByLabelText('Quantidade'), '8');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alimento' }));
    expect(await screen.findByText('Macarrão adicionado ao estoque.')).toBeInTheDocument();
    expect(chamadasDoBanco(banco, 'alimentos', 'insert')[0].valores).toMatchObject({
      nome: 'Macarrão', quantidade: 8, unidade: 'pacote', casa_oracao: 'Amparo - Centro', data_entrada: hojeISO(),
    });
  });
  it('falha de rede mantém o formulário preenchido e mostra o alerta', async () => {
    const { banco } = renderRota('/app/alimentos', { responsavel: tabelasResponsavel() });
    await abrir();
    await userEvent.type(screen.getByLabelText('Quantidade'), '8');
    banco!.falharNa('alimentos', 'insert', 'Failed to fetch');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alimento' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(ERRO_REDE);
    expect(screen.getByLabelText('Alimento')).toHaveValue('Macarrão');
    expect(screen.getByLabelText('Quantidade')).toHaveValue('8');
    expect(screen.getByRole('button', { name: 'Salvar alimento' })).toBeEnabled();
  });
  it('Feijão aparece com 3 pct e Acabando; Cadastrado por usa o nome', async () => {
    renderRota('/app/alimentos', { responsavel: tabelasResponsavel() });
    const linha = (await screen.findAllByText('Feijão'))[0].closest('tr')!;
    expect(within(linha).getByText('3 pct')).toBeInTheDocument();
    expect(within(linha).getByText('Acabando')).toBeInTheDocument();
    expect(within(linha).getByText('Carla')).toBeInTheDocument();
  });
  it('remover o Arroz (em cestas) avisa e não apaga', async () => {
    const { banco } = renderRota('/app/alimentos', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'Remover Arroz' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Arroz está em uma cesta e não pode ser removido. Tire o Arroz das cestas antes.');
    expect(screen.queryByRole('button', { name: 'Remover alimento' })).not.toBeInTheDocument();
    expect(chamadasDoBanco(banco, 'alimentos', 'delete')).toHaveLength(0);
  });
  it('o erro 23503 do banco vira o texto de item ligado a outros dados', async () => {
    const { banco } = renderRota('/app/alimentos', { responsavel: tabelasResponsavel({ visita_cesta_itens: [] }) });
    banco!.falharNa('alimentos', 'delete', 'violates foreign key', '23503');
    await userEvent.click(await screen.findByRole('button', { name: 'Remover Arroz' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Remover alimento' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Esse item está ligado a outros dados e não pode ser removido.');
  });
  it('remover Feijão (fora das cestas) apaga depois da confirmação', async () => {
    const { banco } = renderRota('/app/alimentos', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'Remover Feijão' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Remover alimento' }));
    expect(await screen.findByText('Feijão removido do estoque.')).toBeInTheDocument();
    expect(chamadasDoBanco(banco, 'alimentos', 'delete')).toHaveLength(1);
  });
});
