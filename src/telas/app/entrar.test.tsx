import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { supabase } from '@/integrations/supabase/client';
import { areaJson } from '@/test/area-voluntario';
import { renderRota } from '@/test/render';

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
  it('/acesso vai para /entrar e /minha-area sem sessão também', () => {
    const { unmount } = renderRota('/acesso');
    expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    unmount();
    renderRota('/minha-area');
    expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
  });
  it('Sou responsável aponta para o login do responsável', () => {
    renderRota('/entrar');
    expect(screen.getByRole('link', { name: 'Sou responsável' })).toHaveAttribute('href', '/admin/login');
  });
});
