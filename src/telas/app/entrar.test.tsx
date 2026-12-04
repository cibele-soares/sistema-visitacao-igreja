import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { supabase } from '@/integrations/supabase/client';
import { salvarSessaoVoluntario } from '@/dados/voluntario/sessao';
import { instalarBancoFalso, tabelasResponsavel } from '@/test/area-responsavel';
import { areaJson } from '@/test/area-voluntario';
import { renderRota, sessaoPronta } from '@/test/render';

const rpc = vi.mocked(supabase.rpc) as unknown as ReturnType<typeof vi.fn>;
const alimentos = { podeControlarAlimentos: true, meusAlimentos: [] };

function responder(login: unknown = { data: [{ token: 'tok', expires_at: new Date(Date.now() + 60000).toISOString() }], error: null }) {
  rpc.mockImplementation(async (nome: string) => {
    if (nome === 'voluntario_login') return login;
    return { data: nome === 'voluntario_area' ? areaJson() : alimentos, error: null };
  });
}
async function digitar(codigo: string) {
  await userEvent.type(screen.getByLabelText('Código de entrada'), codigo);
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
}

beforeEach(() => { sessionStorage.clear(); rpc.mockReset(); });

describe('Entrar', () => {
  it('código curto pede o código completo e não chama a RPC', async () => {
    renderRota('/entrar');
    await digitar('AB12');
    expect(screen.getByRole('alert')).toHaveTextContent('Digite o código completo.');
    expect(rpc).not.toHaveBeenCalled();
  });
  it('código inexistente mostra a frase de código inválido', async () => {
    responder({ data: null, error: { message: 'Código inválido' } });
    renderRota('/entrar');
    await digitar('zzzzzz');
    expect(await screen.findByRole('alert')).toHaveTextContent('Esse código não existe. Confira com o responsável do seu grupo.');
    expect(rpc).toHaveBeenCalledWith('voluntario_login', { p_codigo: 'ZZZZZZ' });
  });
  it('outro erro pede para conferir a internet', async () => {
    responder({ data: null, error: { message: 'Failed to fetch' } });
    renderRota('/entrar');
    await digitar('ABC123');
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível entrar. Confira a internet e tente de novo.');
  });
  it('código válido grava o token e abre a área', async () => {
    responder();
    renderRota('/entrar');
    await digitar('ana123');
    expect(await screen.findByRole('heading', { name: 'Olá, Ana' })).toBeInTheDocument();
    expect(sessionStorage.length).toBe(2);
  });
  it('com sessão válida vai direto para a área', async () => {
    responder();
    renderRota('/entrar', { tokenVoluntario: 'tok' });
    expect(await screen.findByRole('heading', { name: 'Olá, Ana' })).toBeInTheDocument();
  });
  it('/acesso vai para /entrar e /minha-area sem sessão também', async () => {
    const { unmount } = renderRota('/acesso');
    expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    unmount();
    renderRota('/minha-area');
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
  });
});

const signIn = (supabase.auth as unknown as { signInWithPassword: ReturnType<typeof vi.fn> }).signInWithPassword;
const sessaoAdmin = { data: { session: { access_token: 't', user: { id: 'u1', email: 'cibele@igreja.org' } } }, error: null };
async function entrarComo(email: string, senha: string) {
  if (email) await userEvent.type(screen.getByLabelText('E-mail'), email);
  if (senha) await userEvent.type(screen.getByLabelText('Senha'), senha);
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
}

describe('Entrar como responsável', () => {
  beforeEach(() => { signIn.mockReset(); });

  it('Sou responsável troca para e-mail e senha e Tenho um código volta', async () => {
    renderRota('/entrar');
    await userEvent.click(screen.getByRole('button', { name: 'Sou responsável' }));
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('type', 'email');
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password');
    expect(screen.queryByLabelText('Código de entrada')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tenho um código' }));
    expect(screen.getByLabelText('Código de entrada')).toBeInTheDocument();
  });
  it('/admin/login abre o modo responsável', async () => {
    renderRota('/admin/login');
    await sessaoPronta();
    expect(screen.getByLabelText('E-mail')).toBeInTheDocument();
  });
  it('e-mail vazio pede e-mail e senha e não chama o servidor', async () => {
    renderRota('/entrar?como=responsavel');
    await entrarComo('', 'abc');
    expect(screen.getByRole('alert')).toHaveTextContent('Escreva o e-mail e a senha.');
    expect(signIn).not.toHaveBeenCalled();
  });
  it('senha errada mostra E-mail ou senha errados', async () => {
    signIn.mockResolvedValue({ data: { session: null }, error: { message: 'Invalid login credentials' } });
    renderRota('/entrar?como=responsavel');
    await entrarComo('cibele@igreja.org', 'errada');
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha errados.');
  });
  it('perfil que não é admin mostra a frase de acesso', async () => {
    const t = tabelasResponsavel();
    t.perfis![0].ativo = false;
    instalarBancoFalso(t);
    signIn.mockResolvedValue(sessaoAdmin);
    renderRota('/entrar?como=responsavel');
    await entrarComo('cibele@igreja.org', 'qualquer-senha');
    expect(await screen.findByRole('alert')).toHaveTextContent('Esse e-mail não tem acesso de responsável.');
  });
  it('erro de rede mostra a frase de internet', async () => {
    signIn.mockImplementation(async () => { throw new Error('Failed to fetch'); });
    renderRota('/entrar?como=responsavel');
    await entrarComo('cibele@igreja.org', 'qualquer-senha');
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível entrar. Confira a internet e tente de novo.');
  });
  it('login certo abre o Painel e limpa o token de voluntário', async () => {
    instalarBancoFalso(tabelasResponsavel());
    signIn.mockResolvedValue(sessaoAdmin);
    renderRota('/entrar?como=responsavel');
    // O token surge depois da tela abrir (outra aba): o login do responsável precisa apagá-lo.
    salvarSessaoVoluntario('velho', new Date(Date.now() + 60000).toISOString());
    await entrarComo('cibele@igreja.org', 'qualquer-senha');
    expect(await screen.findByRole('heading', { name: 'Painel' })).toBeInTheDocument();
    expect(sessionStorage.length).toBe(0);
  });
});
