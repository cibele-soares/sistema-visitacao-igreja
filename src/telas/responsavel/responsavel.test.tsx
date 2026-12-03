import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { supabase } from '@/integrations/supabase/client';
import { areaJson } from '@/test/area-voluntario';
import { tabelasResponsavel } from '@/test/area-responsavel';
import { renderRota } from '@/test/render';
import { ERRO_REDE } from '@/dados/responsavel/erros';

const rpc = vi.mocked(supabase.rpc) as unknown as ReturnType<typeof vi.fn>;
const auth = supabase.auth as unknown as Record<string, ReturnType<typeof vi.fn>>;

beforeEach(() => { sessionStorage.clear(); rpc.mockReset(); auth.updateUser.mockClear(); auth.signOut.mockClear(); });

describe('Menu e guardas do responsável', () => {
  it('abre o Painel, mostra Pedidos com o selo e não mostra Grupo', async () => {
    const t = tabelasResponsavel();
    t.voluntarios_pendentes![0].status = 'recusado'; // só pp1 fica pendente; recusado não entra no selo
    renderRota('/app', { responsavel: t });
    expect(await screen.findByRole('heading', { name: 'Painel' })).toBeInTheDocument();
    const menu = screen.getByRole('navigation', { name: 'Menu principal' });
    expect(within(menu).getByRole('link', { name: /Pedidos/ })).toHaveTextContent('1 pendentes');
    expect(within(menu).queryByRole('link', { name: 'Grupo' })).not.toBeInTheDocument();
    expect(within(menu).getByText('Mais').closest('button')).toHaveTextContent('tem novidades');
  });
  it('o responsável em /app/grupo volta para o Painel', async () => {
    renderRota('/app/grupo', { responsavel: tabelasResponsavel() });
    expect(await screen.findByRole('heading', { name: 'Painel' })).toBeInTheDocument();
  });
  it('o voluntário em /app/pedidos volta para o início', async () => {
    rpc.mockImplementation(async (nome: string) => ({
      data: nome === 'voluntario_area' ? areaJson() : { podeControlarAlimentos: true, meusAlimentos: [] }, error: null,
    }));
    renderRota('/app/pedidos', { tokenVoluntario: 'tok' });
    expect(await screen.findByRole('heading', { name: 'Olá, Ana' })).toBeInTheDocument();
  });
  it('visita marcada mostra Registrar visita e Mudar a cesta para o responsável', async () => {
    renderRota('/app/visitas/vis-hoje', { responsavel: tabelasResponsavel() });
    expect(await screen.findByRole('link', { name: 'Registrar visita' })).toHaveAttribute('href', '/app/registros/vis-hoje');
    expect(screen.getByRole('link', { name: 'Mudar a cesta' })).toHaveAttribute('href', '/app/cestas?visita=vis-hoje');
  });
});

describe('Perfil do responsável', () => {
  it('mostra o e-mail como texto', async () => {
    renderRota('/app/perfil', { responsavel: tabelasResponsavel() });
    expect(await screen.findByText('E-mail: cibele@igreja.org')).toBeInTheDocument();
    expect(screen.queryByLabelText('E-mail')).not.toBeInTheDocument();
  });
  it('trocar a senha chama auth.updateUser', async () => {
    renderRota('/app/perfil', { responsavel: tabelasResponsavel() });
    await userEvent.type(await screen.findByLabelText('Nova senha'), 'senha-nova-123');
    await userEvent.type(screen.getByLabelText('Confirmar nova senha'), 'senha-nova-123');
    await userEvent.click(screen.getByRole('button', { name: 'Alterar senha' }));
    await waitFor(() => expect(auth.updateUser).toHaveBeenCalledWith({ password: 'senha-nova-123' }));
    expect(await screen.findByText('Senha alterada.')).toBeInTheDocument();
  });
  it('senha curta não chama o servidor', async () => {
    renderRota('/app/perfil', { responsavel: tabelasResponsavel() });
    await userEvent.type(await screen.findByLabelText('Nova senha'), 'curta');
    await userEvent.click(screen.getByRole('button', { name: 'Alterar senha' }));
    expect(await screen.findByText('A senha precisa ter pelo menos 8 caracteres.')).toBeInTheDocument();
    expect(auth.updateUser).not.toHaveBeenCalled();
  });
  it('senha igual à atual mostra a frase de senha diferente', async () => {
    auth.updateUser.mockResolvedValueOnce({ data: {}, error: { message: 'New password should be different from the old password.' } });
    renderRota('/app/perfil', { responsavel: tabelasResponsavel() });
    await userEvent.type(await screen.findByLabelText('Nova senha'), 'senha-nova-123');
    await userEvent.type(screen.getByLabelText('Confirmar nova senha'), 'senha-nova-123');
    await userEvent.click(screen.getByRole('button', { name: 'Alterar senha' }));
    expect(await screen.findByText('A nova senha precisa ser diferente da atual.')).toBeInTheDocument();
    expect(screen.getByLabelText('Nova senha')).toHaveValue('senha-nova-123');
  });
  it('salvar o nome grava em perfis', async () => {
    const { banco } = renderRota('/app/perfil', { responsavel: tabelasResponsavel() });
    const nome = await screen.findByLabelText('Nome');
    await userEvent.clear(nome);
    await userEvent.type(nome, 'Cibele S.');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar dados' }));
    expect(await screen.findByText('Dados salvos.')).toBeInTheDocument();
    expect(banco!.tabelas.perfis![0].nome).toBe('Cibele S.');
  });
  it('falha de rede ao salvar o nome mostra o erro e mantém o texto', async () => {
    const { banco } = renderRota('/app/perfil', { responsavel: tabelasResponsavel() });
    const nome = await screen.findByLabelText('Nome');
    banco!.falharNa('perfis', 'update', 'Failed to fetch');
    await userEvent.clear(nome);
    await userEvent.type(nome, 'Cibele S.');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar dados' }));
    expect(await screen.findByText(ERRO_REDE)).toBeInTheDocument();
    expect(screen.getByLabelText('Nome')).toHaveValue('Cibele S.');
  });
  it('Sair do site chama auth.signOut e volta para Entrar', async () => {
    renderRota('/app/perfil', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'Sair do site' }));
    const gaveta = await screen.findByRole('dialog');
    expect(gaveta).toHaveTextContent('Para entrar de novo, use seu e-mail e senha.');
    await userEvent.click(within(gaveta).getByRole('button', { name: 'Sair do site' }));
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(auth.signOut).toHaveBeenCalled();
  });
});

describe('Painel do responsável', () => {
  const comUmPedido = () => {
    const t = tabelasResponsavel();
    t.voluntarios_pendentes![0].status = 'recusado';
    return t;
  };
  it('mostra o que fazer hoje e os números', async () => {
    renderRota('/app', { responsavel: comUmPedido() });
    expect(await screen.findByRole('link', { name: /1 pedido pendente/ })).toHaveAttribute('href', '/app/pedidos');
    expect(screen.getByRole('link', { name: /2 visitas esperando registro/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /1 dúvida sem resposta/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '1 itens acabando' })).toBeInTheDocument();
  });
  it('a próxima visita sem dia aparece com Sem dia marcado', async () => {
    renderRota('/app', { responsavel: tabelasResponsavel() });
    const tabela = await screen.findByRole('table', { name: 'Próximas visitas' });
    expect(within(tabela).getByText('Sem dia marcado')).toBeInTheDocument();
    expect(within(tabela).getByText('Seu João')).toBeInTheDocument();
  });
  it('salvar o saldo chama a RPC com o valor em número', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    renderRota('/app', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: /Saldo Mercado Pago/ }));
    const campo = screen.getByLabelText('Saldo Mercado Pago (R$)');
    await userEvent.clear(campo);
    await userEvent.type(campo, '300,50');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar saldo' }));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('definir_saldo_mercado_pago', { p_valor: 300.5 }));
  });
  it.each([['1.250,50', 1250.5], ['1.250', 1250]])('saldo "%s" vira %d', async (digitado, esperado) => {
    rpc.mockResolvedValue({ data: null, error: null });
    renderRota('/app', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: /Saldo Mercado Pago/ }));
    const campo = screen.getByLabelText('Saldo Mercado Pago (R$)');
    await userEvent.clear(campo);
    await userEvent.type(campo, digitado);
    await userEvent.click(screen.getByRole('button', { name: 'Salvar saldo' }));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('definir_saldo_mercado_pago', { p_valor: esperado }));
  });
  it('saldo "1e3" é recusado e não chama o servidor', async () => {
    renderRota('/app', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: /Saldo Mercado Pago/ }));
    const campo = screen.getByLabelText('Saldo Mercado Pago (R$)');
    await userEvent.clear(campo);
    await userEvent.type(campo, '1e3');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar saldo' }));
    expect(await screen.findByText('Digite um valor válido. Exemplo: 1250,50')).toBeInTheDocument();
    expect(rpc).not.toHaveBeenCalled();
  });
  it('saldo com falha de rede mantém o valor e mostra o erro', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Failed to fetch' } });
    renderRota('/app', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: /Saldo Mercado Pago/ }));
    const campo = screen.getByLabelText('Saldo Mercado Pago (R$)');
    await userEvent.clear(campo);
    await userEvent.type(campo, '300,50');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar saldo' }));
    expect(await screen.findByText(ERRO_REDE)).toBeInTheDocument();
    expect(screen.getByLabelText('Saldo Mercado Pago (R$)')).toHaveValue('300,50');
  });
});

describe('Pedidos do responsável', () => {
  it('aprovar a família chama a RPC e oferece marcar visita', async () => {
    rpc.mockResolvedValue({ data: { id: 'nova-1' }, error: null });
    renderRota('/app/pedidos', { responsavel: tabelasResponsavel() });
    const cartao = await screen.findByRole('article', { name: 'Dona Rosa' });
    await userEvent.click(within(cartao).getByRole('button', { name: 'Aprovar' }));
    expect(await screen.findByText('Dona Rosa aprovada.')).toBeInTheDocument();
    expect(rpc).toHaveBeenCalledWith('aprovar_pessoa_pendente', { p_id: 'pp1' });
    expect(screen.getByRole('link', { name: /Marcar visita para ela/ })).toHaveAttribute('href', '/app/visitas/nova?familia=nova-1');
  });
  it('aprovar o voluntário mostra um código de 10 caracteres', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    renderRota('/app/pedidos', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: /Voluntários \(1\)/ }));
    await userEvent.click(within(screen.getByRole('article', { name: 'Davi' })).getByRole('button', { name: 'Aprovar' }));
    expect(await screen.findByRole('heading', { name: 'Código de Davi' })).toBeInTheDocument();
    expect(screen.getByTestId('codigo-gerado').textContent).toHaveLength(10);
  });
  it('pedido de voluntário sem idade mostra Idade não informada', async () => {
    renderRota('/app/pedidos', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: /Voluntários \(1\)/ }));
    expect(within(screen.getByRole('article', { name: 'Davi' })).getByText(/Idade não informada/)).toBeInTheDocument();
  });
  it('dois cliques rápidos em Aprovar chamam a RPC uma vez', async () => {
    // A resposta demora: os dois cliques acontecem com o primeiro envio ainda em andamento.
    rpc.mockImplementation(() => new Promise((ok) => setTimeout(() => ok({ data: { id: 'nova-1' }, error: null }), 80)));
    renderRota('/app/pedidos', { responsavel: tabelasResponsavel() });
    const botao = within(await screen.findByRole('article', { name: 'Dona Rosa' })).getByRole('button', { name: 'Aprovar' });
    await userEvent.dblClick(botao);
    await screen.findByText('Dona Rosa aprovada.');
    expect(rpc.mock.calls.filter(([n]) => n === 'aprovar_pessoa_pendente')).toHaveLength(1);
  });
  it('o código continua na tela ao trocar de aba e voltar, e some só em Fechar', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    renderRota('/app/pedidos', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: /Voluntários \(1\)/ }));
    await userEvent.click(within(screen.getByRole('article', { name: 'Davi' })).getByRole('button', { name: 'Aprovar' }));
    const codigo = (await screen.findByTestId('codigo-gerado')).textContent;
    await userEvent.click(screen.getByRole('button', { name: /Ver depois \(2\)/ }));
    await userEvent.click(screen.getByRole('button', { name: /Famílias/ }));
    expect(screen.getByTestId('codigo-gerado')).toHaveTextContent(codigo!);
    await userEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByTestId('codigo-gerado')).not.toBeInTheDocument();
  });
  it('Copiar código avisa quando copiou e mantém o código se a cópia falhar', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('negado'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    renderRota('/app/pedidos', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: /Voluntários \(1\)/ }));
    await userEvent.click(within(screen.getByRole('article', { name: 'Davi' })).getByRole('button', { name: 'Aprovar' }));
    const codigo = (await screen.findByTestId('codigo-gerado')).textContent!;
    await userEvent.click(screen.getByRole('button', { name: 'Copiar código' }));
    expect(await screen.findByText('Código copiado.')).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(codigo);
    await userEvent.click(screen.getByRole('button', { name: 'Copiar código' }));
    await waitFor(() => expect(screen.queryByText('Código copiado.')).not.toBeInTheDocument());
    expect(screen.getByTestId('codigo-gerado')).toHaveTextContent(codigo);
  });
  it('Solicitação não encontrada mostra a frase certa e nenhum código', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Solicitação não encontrada' } });
    renderRota('/app/pedidos', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: /Voluntários \(1\)/ }));
    await userEvent.click(within(screen.getByRole('article', { name: 'Davi' })).getByRole('button', { name: 'Aprovar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Esse pedido já foi resolvido por outra pessoa. A lista foi atualizada.');
    expect(screen.queryByTestId('codigo-gerado')).not.toBeInTheDocument();
  });
  it('Ver depois grava status recusado', async () => {
    const { banco } = renderRota('/app/pedidos', { responsavel: tabelasResponsavel() });
    const cartao = await screen.findByRole('article', { name: 'Dona Rosa' });
    expect(within(cartao).queryByRole('button', { name: 'Excluir de vez' })).not.toBeInTheDocument();
    await userEvent.click(within(cartao).getByRole('button', { name: 'Ver depois' }));
    await waitFor(() => expect(banco!.chamadas.some((c) => c.tabela === 'pessoas_pendentes' && c.acao === 'update' && (c.valores as { status: string }).status === 'recusado')).toBe(true));
    expect(await screen.findByText('Pedido de Dona Rosa foi para Ver depois.')).toBeInTheDocument();
  });
  it('a aba Ver depois junta famílias e voluntários com a etiqueta do tipo', async () => {
    renderRota('/app/pedidos', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: /Ver depois \(2\)/ }));
    expect(within(screen.getByRole('article', { name: 'Seu Paulo' })).getByText('Família')).toBeInTheDocument();
    expect(within(screen.getByRole('article', { name: 'Eva' })).getByText('Voluntário')).toBeInTheDocument();
  });
  it('Excluir de vez só apaga depois da confirmação', async () => {
    const { banco } = renderRota('/app/pedidos', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: /Ver depois \(2\)/ }));
    await userEvent.click(within(screen.getByRole('article', { name: 'Seu Paulo' })).getByRole('button', { name: 'Excluir de vez' }));
    const gaveta = await screen.findByRole('dialog');
    expect(gaveta).toHaveTextContent('Excluir o pedido de Seu Paulo de vez?');
    expect(gaveta).toHaveTextContent('Os dados do pedido são apagados e não tem como desfazer.');
    expect(banco!.chamadas.some((c) => c.acao === 'delete')).toBe(false);
    await userEvent.click(within(gaveta).getByRole('button', { name: 'Excluir de vez' }));
    await waitFor(() => expect(banco!.tabelas.pessoas_pendentes!.some((p) => p.id === 'pp2')).toBe(false));
  });
});
