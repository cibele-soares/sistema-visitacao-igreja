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

describe.each([
  ['/app/perfil', 'Sair do site'],
  ['/app', 'Sua próxima visita'],
  ['/app/visitas', 'Minhas visitas'],
  ['/app/visitas/vis1', 'Registrar visita'],
  ['/app/visitas/vis1/registrar', 'A visita aconteceu?'],
])('axe em %s', (rota, espera) => {
  it('não tem violações', async () => {
    rpc.mockImplementation(async (nome: string) => ({
      data: nome === 'voluntario_area' ? areaJson() : { podeControlarAlimentos: true, meusAlimentos: [] }, error: null,
    }));
    const { container } = renderRota(rota, { tokenVoluntario: 'tok' });
    await screen.findAllByText(espera);
    const resultado = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(resultado.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
  });
});
