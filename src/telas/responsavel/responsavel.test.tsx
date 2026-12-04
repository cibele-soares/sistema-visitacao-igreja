import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { supabase } from '@/integrations/supabase/client';
import { areaJson } from '@/test/area-voluntario';
import { emitirAuth, tabelasResponsavel } from '@/test/area-responsavel';
import { renderRota } from '@/test/render';
import { ERRO_REDE } from '@/dados/responsavel/erros';

const rpc = vi.mocked(supabase.rpc) as unknown as ReturnType<typeof vi.fn>;
const auth = supabase.auth as unknown as Record<string, ReturnType<typeof vi.fn>>;

const sessaoAdmin = { access_token: 't2', user: { id: 'u1', email: 'cibele@igreja.org' } };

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
  it('a confirmação "Senha alterada." continua na tela quando o Supabase avisa USER_UPDATED', async () => {
    renderRota('/app/perfil', { responsavel: tabelasResponsavel() });
    await userEvent.type(await screen.findByLabelText('Nova senha'), 'senha-nova-123');
    await userEvent.type(screen.getByLabelText('Confirmar nova senha'), 'senha-nova-123');
    await userEvent.click(screen.getByRole('button', { name: 'Alterar senha' }));
    const aviso = await screen.findByText('Senha alterada.');
    await emitirAuth('USER_UPDATED', sessaoAdmin, true);
    expect(screen.getByText('Senha alterada.')).toBe(aviso);
  });
  it('a sessão do responsável que acaba leva para a entrada do responsável', async () => {
    renderRota('/app/perfil', { responsavel: tabelasResponsavel() });
    await screen.findByLabelText('Nova senha');
    await emitirAuth('SIGNED_OUT', null);
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toBeInTheDocument();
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
    expect(screen.getByLabelText('E-mail')).toBeInTheDocument();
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
    expect(screen.getByRole('link', { name: '1 item acabando' })).toBeInTheDocument();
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
  it.each(['1.25', '10.5'])('saldo "%s" é recusado: o ponto só separa milhar', async (digitado) => {
    renderRota('/app', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: /Saldo Mercado Pago/ }));
    const campo = screen.getByLabelText('Saldo Mercado Pago (R$)');
    await userEvent.clear(campo);
    await userEvent.type(campo, digitado);
    await userEvent.click(screen.getByRole('button', { name: 'Salvar saldo' }));
    expect(await screen.findByText('Digite um valor válido. Exemplo: 1250,50')).toBeInTheDocument();
    expect(rpc).not.toHaveBeenCalledWith('definir_saldo_mercado_pago', expect.anything());
  });
  it('os números do painel concordam no singular e no plural', async () => {
    const t = tabelasResponsavel();
    renderRota('/app', { responsavel: t });
    expect(await screen.findByRole('link', { name: '1 item acabando' })).toBeInTheDocument();
    const secao = screen.getByRole('region', { name: 'Números de hoje' });
    const nomes = within(secao).getAllByRole('link').map((l) => l.getAttribute('aria-label'));
    expect(nomes).toContain('1 visita feita');
    expect(nomes).toContain('1 cesta entregue');
    expect(nomes).toContain('2 visitas marcadas');
    expect(nomes.some((n) => /^1 (visitas|cestas|itens|famílias|voluntários|grupos)/.test(n ?? ''))).toBe(false);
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

describe('Visitas do responsável', () => {
  it('em Marcadas a visita sem dia fica por último, com Sem dia marcado e Registrar', async () => {
    renderRota('/app/visitas', { responsavel: tabelasResponsavel() });
    const tabela = await screen.findByRole('table', { name: 'Visitas' });
    const linhas = within(tabela).getAllByRole('row').slice(1);
    expect(linhas).toHaveLength(2);
    expect(linhas[0]).toHaveTextContent('Dona Maria');
    expect(linhas[1]).toHaveTextContent('Seu João');
    expect(linhas[1]).toHaveTextContent('Sem dia marcado');
    expect(within(linhas[1]).getByRole('link', { name: /Registrar/ })).toHaveAttribute('href', '/app/registros/vis-semdia');
  });
  it('Remover pede confirmação e só apaga depois dela', async () => {
    const { banco } = renderRota('/app/visitas', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: /Remover visita de Seu João/ }));
    const gaveta = await screen.findByRole('dialog');
    expect(gaveta).toHaveTextContent('Remover a visita de Seu João?');
    expect(banco!.chamadas.some((c) => c.tabela === 'visitas' && c.acao === 'delete')).toBe(false);
    await userEvent.click(within(gaveta).getByRole('button', { name: 'Remover visita' }));
    await waitFor(() => expect(banco!.tabelas.visitas!.some((v) => v.id === 'vis-semdia')).toBe(false));
    expect(await screen.findByText('Visita de Seu João removida.')).toBeInTheDocument();
  });
  it('as visitas feitas não têm Remover', async () => {
    renderRota('/app/visitas', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: /Feitas/ }));
    expect(screen.getByText('Família Lima')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Remover/ })).not.toBeInTheDocument();
  });
});

describe('Marcar visita', () => {
  const escolher = async (nome: string) => {
    await userEvent.click(await screen.findByRole('button', { name: new RegExp(nome) }));
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  };
  it('Dona Maria (com visita marcada) não aparece e a Família Lima (só com visita feita) aparece', async () => {
    renderRota('/app/visitas/nova', { responsavel: tabelasResponsavel() });
    expect(await screen.findByRole('button', { name: /Família Lima/ })).toHaveTextContent('Rua C, 30');
    expect(screen.queryByRole('button', { name: /Dona Maria/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Seu João/ })).not.toBeInTheDocument();
  });
  it('sem família livre mostra a frase e o link Ver famílias', async () => {
    const t = tabelasResponsavel();
    t.pessoas = t.pessoas!.filter((p) => p.id !== 'lima');
    renderRota('/app/visitas/nova', { responsavel: t });
    expect(await screen.findByText('Todas as famílias já têm visita marcada.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver famílias' })).toHaveAttribute('href', '/app/familias');
  });
  it('marcar grava data e hora escolhidas e abre Montar a cesta', async () => {
    const { banco } = renderRota('/app/visitas/nova', { responsavel: tabelasResponsavel() });
    await escolher('Família Lima');
    await escolher('Grupo 1');
    fireEvent.change(await screen.findByLabelText('Dia'), { target: { value: '2026-12-20' } });
    fireEvent.change(screen.getByLabelText('Hora'), { target: { value: '14:30' } });
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Marcar visita' }));
    expect(await screen.findByRole('heading', { name: 'Visita marcada' })).toBeInTheDocument();
    const nova = banco!.chamadas.find((c) => c.tabela === 'visitas' && c.acao === 'insert')!.valores as Record<string, string>;
    expect(nova).toMatchObject({ pessoa_id: 'lima', grupo_id: 'g1', data_marcada: '2026-12-20', hora_marcada: '14:30' });
    expect(screen.getByRole('link', { name: 'Montar a cesta' }).getAttribute('href')).toMatch(/^\/app\/cestas\?visita=.+/);
  });
  it('falha de rede na confirmação mantém o resumo e mostra o alerta', async () => {
    const { banco } = renderRota('/app/visitas/nova', { responsavel: tabelasResponsavel() });
    await escolher('Família Lima');
    await escolher('Grupo 1');
    await userEvent.click(await screen.findByRole('button', { name: 'Continuar' }));
    banco!.falharNa('visitas', 'insert', 'Failed to fetch');
    await userEvent.click(await screen.findByRole('button', { name: 'Marcar visita' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(ERRO_REDE);
    expect(screen.getByText('Família Lima')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Marcar visita' })).toBeEnabled();
  });
  it('?familia= de família livre abre no passo do grupo e a de família ocupada abre no passo 1', async () => {
    const { unmount } = renderRota('/app/visitas/nova?familia=lima', { responsavel: tabelasResponsavel() });
    expect(await screen.findByRole('heading', { name: 'Qual grupo vai visitar?' })).toBeInTheDocument();
    unmount();
    renderRota('/app/visitas/nova?familia=maria', { responsavel: tabelasResponsavel() });
    expect(await screen.findByRole('heading', { name: 'Qual família vai receber a visita?' })).toBeInTheDocument();
  });
});

describe('Registros do responsável', () => {
  it('Esperando registro lista a visita de hoje e a sem dia', async () => {
    renderRota('/app/registros', { responsavel: tabelasResponsavel() });
    const esperando = await screen.findByRole('region', { name: 'Esperando registro (2)' });
    const itens = within(esperando).getAllByRole('listitem');
    expect(itens[0]).toHaveTextContent('Dona Maria');
    expect(itens[1]).toHaveTextContent('Seu João');
    expect(itens[1]).toHaveTextContent('Sem dia marcado');
    expect(within(itens[1]).getByRole('link', { name: /Registrar/ })).toHaveAttribute('href', '/app/registros/vis-semdia');
  });
  it('Visitas registradas junta feitas e não feitas, da mais nova para a mais velha', async () => {
    renderRota('/app/registros', { responsavel: tabelasResponsavel() });
    const tabela = await screen.findByRole('table', { name: 'Registros de visitas' });
    const linhas = within(tabela).getAllByRole('row').slice(1);
    expect(linhas).toHaveLength(2);
    expect(linhas[0]).toHaveTextContent('Dona Maria');
    expect(linhas[0]).toHaveTextContent('Não estava em casa');
    expect(linhas[1]).toHaveTextContent('Família Lima');
    expect(linhas[1]).toHaveTextContent('Tudo bem');
    expect(within(linhas[0]).queryByRole('link', { name: /Editar/ })).not.toBeInTheDocument();
    expect(within(linhas[1]).getByRole('link', { name: /Editar/ })).toHaveAttribute('href', '/app/registros/vis-feita');
  });
  it('Desfazer registro da visita não feita chama reabrir_visita, sem falar de estoque', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    renderRota('/app/registros', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'Desfazer registro da visita de Dona Maria' }));
    const gaveta = await screen.findByRole('dialog');
    expect(gaveta).toHaveTextContent('Desfazer o registro da visita de Dona Maria?');
    expect(gaveta).toHaveTextContent('A visita volta para as marcadas.');
    expect(gaveta).not.toHaveTextContent('estoque');
    expect(rpc).not.toHaveBeenCalledWith('reabrir_visita', expect.anything());
    await userEvent.click(within(gaveta).getByRole('button', { name: 'Desfazer registro' }));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('reabrir_visita', { p_visita_id: 'vis-naofeita' }));
    expect(await screen.findByText('Visita de Dona Maria voltou para marcadas.')).toBeInTheDocument();
  });
  it('a confirmação da visita feita com cesta entregue fala do estoque', async () => {
    renderRota('/app/registros', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'Desfazer registro da visita de Família Lima' }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('A visita volta para as marcadas e a cesta volta para o estoque.');
  });
  it('erro ao desfazer mostra o alerta com a frase do app', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Failed to fetch' } });
    renderRota('/app/registros', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'Desfazer registro da visita de Dona Maria' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Desfazer registro' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(ERRO_REDE);
  });
});

describe('Dúvidas do responsável', () => {
  it('o cartão tem Ligar e WhatsApp com o telefone da pessoa', async () => {
    renderRota('/app/duvidas', { responsavel: tabelasResponsavel() });
    const cartao = await screen.findByRole('article', { name: 'Como ajudar?' });
    expect(within(cartao).getByRole('link', { name: 'Ligar' })).toHaveAttribute('href', 'tel:+5511955550001');
    expect(within(cartao).getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', 'https://wa.me/5511955550001');
  });
  it('nome vazio aparece como Sem nome', async () => {
    const t = tabelasResponsavel();
    t.duvidas![0].nome = '';
    renderRota('/app/duvidas', { responsavel: t });
    expect(await screen.findByText(/Sem nome/)).toBeInTheDocument();
  });
  it('marcar como respondida grava status respondida e some de Pendentes', async () => {
    const { banco } = renderRota('/app/duvidas', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'Marcar como respondida' }));
    expect(await screen.findByText('Dúvida movida para Respondidas.')).toBeInTheDocument();
    const grav = banco!.chamadas.find((c) => c.tabela === 'duvidas' && c.acao === 'update')!;
    expect(grav.valores).toMatchObject({ status: 'respondida' });
    expect(screen.queryByRole('article', { name: 'Como ajudar?' })).not.toBeInTheDocument();
  });
  it('voltar para pendentes grava status pendente', async () => {
    const { banco } = renderRota('/app/duvidas', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: /Respondidas/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Voltar para pendentes' }));
    expect(await screen.findByText('Dúvida voltou para Pendentes.')).toBeInTheDocument();
    expect(banco!.chamadas.find((c) => c.tabela === 'duvidas' && c.acao === 'update')!.valores).toMatchObject({ status: 'pendente' });
  });
  it('falha de rede mostra o alerta e a dúvida continua pendente', async () => {
    const { banco } = renderRota('/app/duvidas', { responsavel: tabelasResponsavel() });
    banco!.falharNa('duvidas', 'update', 'Failed to fetch');
    await userEvent.click(await screen.findByRole('button', { name: 'Marcar como respondida' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(ERRO_REDE);
    expect(screen.getByRole('article', { name: 'Como ajudar?' })).toBeInTheDocument();
  });
});

describe('Alimentos do voluntário com permissão', () => {
  it('em /app/alimentos continua vendo Alimentos que cadastrei', async () => {
    rpc.mockImplementation(async (nome: string) => ({
      data: nome === 'voluntario_area' ? areaJson() : { podeControlarAlimentos: true, meusAlimentos: [] }, error: null,
    }));
    renderRota('/app/alimentos', { tokenVoluntario: 'tok' });
    expect(await screen.findByRole('heading', { name: 'Alimentos que cadastrei' })).toBeInTheDocument();
  });
});
