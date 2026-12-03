import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { supabase } from '@/integrations/supabase/client';
import { areaJson } from '@/test/area-voluntario';
import { renderRota } from '@/test/render';

const rpc = vi.mocked(supabase.rpc) as unknown as ReturnType<typeof vi.fn>;

function responder(controla: boolean) {
  rpc.mockImplementation(async (nome: string) => {
    if (nome === 'voluntario_area') {
      const a = areaJson();
      return { data: { ...a, voluntario: { ...a.voluntario, podeControlarAlimentos: controla } }, error: null };
    }
    if (nome === 'voluntario_alimentos_info') return { data: { podeControlarAlimentos: controla, meusAlimentos: [] }, error: null };
    return { data: null, error: null };
  });
}

beforeEach(() => { sessionStorage.clear(); rpc.mockReset(); });

describe('Menu da área', () => {
  it('sem controle de alimentos não mostra Alimentos', async () => {
    responder(false);
    renderRota('/app', { tokenVoluntario: 'tok' });
    const menu = await screen.findByRole('navigation', { name: 'Menu principal' });
    expect(within(menu).queryByRole('link', { name: 'Alimentos' })).not.toBeInTheDocument();
    expect(within(menu).getByRole('link', { name: 'Perfil' })).toBeInTheDocument();
  });
  it('com controle de alimentos mostra Alimentos', async () => {
    responder(true);
    renderRota('/app', { tokenVoluntario: 'tok' });
    const menu = await screen.findByRole('navigation', { name: 'Menu principal' });
    expect(within(menu).getByRole('link', { name: 'Alimentos' })).toBeInTheDocument();
  });
  it('sem alimentos, /app/alimentos volta para o início', async () => {
    responder(false);
    renderRota('/app/alimentos', { tokenVoluntario: 'tok' });
    expect(await screen.findByRole('heading', { name: 'Olá, Ana' })).toBeInTheDocument();
  });
});

describe('Perfil', () => {
  it('Sair do site, com confirmação, encerra a sessão e volta para Entrar', async () => {
    responder(true);
    renderRota('/app/perfil', { tokenVoluntario: 'tok' });
    await userEvent.click(await screen.findByRole('button', { name: 'Sair do site' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sair do site' }));
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(rpc).toHaveBeenCalledWith('voluntario_logout', { p_token: 'tok' });
    expect(sessionStorage.length).toBe(0);
  });
});
