import axe from 'axe-core';
import { renderRota } from '@/test/render';

describe.each(['/', '/entrar', '/doar', '/termos', '/privacidade'])('axe em %s', (rota) => {
  it('não tem violações', async () => {
    const { container } = renderRota(rota);
    const resultado = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(resultado.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
  });
});
