import { screen } from '@testing-library/react';
import axe from 'axe-core';
import { vi } from 'vitest';
import { supabase } from '@/integrations/supabase/client';
import { areaJson } from '@/test/area-voluntario';
import { renderRota } from '@/test/render';

const rpc = vi.mocked(supabase.rpc) as unknown as ReturnType<typeof vi.fn>;

describe.each(['/', '/entrar', '/doar', '/termos', '/privacidade', '/indicar', '/ser-voluntario', '/duvidas'])('axe em %s', (rota) => {
  it('não tem violações', async () => {
    const { container } = renderRota(rota);
    if (rota === '/doar') await screen.findByAltText('QR Code do PIX da igreja');
    const resultado = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(resultado.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
  });
});

describe('axe em /app/perfil', () => {
  it('não tem violações', async () => {
    rpc.mockImplementation(async (nome: string) => ({
      data: nome === 'voluntario_area' ? areaJson() : { podeControlarAlimentos: true, meusAlimentos: [] }, error: null,
    }));
    const { container } = renderRota('/app/perfil', { tokenVoluntario: 'tok' });
    await screen.findByRole('button', { name: 'Sair do site' });
    const resultado = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(resultado.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
  });
});
