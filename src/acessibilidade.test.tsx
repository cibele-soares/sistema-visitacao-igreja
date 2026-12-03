import { fireEvent, screen } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, beforeEach, vi } from 'vitest';
import { supabase } from '@/integrations/supabase/client';
import { tabelasResponsavel } from '@/test/area-responsavel';
import { areaJson } from '@/test/area-voluntario';
import { renderRota } from '@/test/render';

const rpc = vi.mocked(supabase.rpc) as unknown as ReturnType<typeof vi.fn>;

describe.each(['/', '/entrar', '/entrar?como=responsavel', '/doar', '/termos', '/privacidade', '/indicar', '/ser-voluntario', '/duvidas'])('axe em %s', (rota) => {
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
  ['/app/grupo', 'Visitas do grupo'],
  ['/app/alimentos', 'Alimentos que cadastrei'],
  ['/app/alimentos/novo', 'Qual alimento?'],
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

describe('axe em /app/grupo como não líder', () => {
  it('não tem violações', async () => {
    const a = areaJson();
    rpc.mockImplementation(async (nome: string) => ({
      data: nome === 'voluntario_area' ? { ...a, grupos: [{ id: 'g1', nome: 'Grupo Norte', liderId: 'v2', voluntarioIds: ['v1', 'v2'] }] } : { podeControlarAlimentos: true, meusAlimentos: [] }, error: null,
    }));
    const { container } = renderRota('/app/grupo', { tokenVoluntario: 'tok' });
    await screen.findAllByText('Quem está no grupo');
    const resultado = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(resultado.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
  });
});

describe('axe em /app/perfil como responsável', () => {
  it('não tem violações', async () => {
    const { container } = renderRota('/app/perfil', { responsavel: tabelasResponsavel() });
    await screen.findByText('E-mail: cibele@igreja.org');
    const resultado = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(resultado.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
  });
});

describe.each([
  ['/app', 'Para fazer hoje'],
  ['/app/pedidos', 'Famílias (1)'],
])('axe em %s como responsável', (rota, espera) => {
  it('não tem violações', async () => {
    const { container } = renderRota(rota, { responsavel: tabelasResponsavel() });
    await screen.findAllByText(espera);
    const resultado = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(resultado.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
  });
});

describe.each([
  ['/app/visitas', 'Marcadas'],
  ['/app/visitas/nova', 'Qual família vai receber a visita?'],
  ['/app/cestas', 'Cesta de Dona Maria'],
  ['/app/registros', 'Visitas registradas'],
  ['/app/registros/vis-hoje', 'A visita aconteceu?'],
  ['/app/alimentos', 'Alimentos e estoque'],
  ['/app/duvidas', 'Dúvidas recebidas'],
])('axe em %s como responsável', (rota, espera) => {
  it('não tem violações', async () => {
    const { container } = renderRota(rota, { responsavel: tabelasResponsavel() });
    await screen.findAllByText(espera);
    const resultado = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(resultado.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
  });
});

// O axe confere o rótulo dos botões num canvas, que o jsdom não tem; sem isto ele escreve erro no console.
const semCanvas = () => {
  const espia = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  return () => espia.mockRestore();
};

describe.each([
  ['/app/familias', 'Famílias cadastradas'],
  ['/app/voluntarios', 'Lista geral'],
  ['/app/grupos', 'Montagem dos grupos'],
])('axe em %s como responsável', (rota, espera) => {
  let restaurar = () => {};
  beforeEach(() => { restaurar = semCanvas(); });
  afterEach(() => restaurar());
  it('não tem violações', async () => {
    const { container } = renderRota(rota, { responsavel: tabelasResponsavel() });
    await screen.findAllByText(espera);
    const resultado = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(resultado.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
  });
});

describe('axe na aba Presença dos voluntários', () => {
  let restaurar = () => {};
  beforeEach(() => { restaurar = semCanvas(); });
  afterEach(() => restaurar());
  it('não tem violações', async () => {
    const { container } = renderRota('/app/voluntarios', { responsavel: tabelasResponsavel() });
    fireEvent.click(await screen.findByRole('button', { name: 'Presença' }));
    await screen.findByRole('group', { name: 'Visita a Família Lima' });
    const resultado = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(resultado.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
  });
});
