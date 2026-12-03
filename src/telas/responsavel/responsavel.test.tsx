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
