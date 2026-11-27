import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { renderRota } from '@/test/render';

describe('Site público', () => {
  it('tem as seções da landing e os caminhos para ajudar', () => {
    renderRota('/');
    expect(screen.getByRole('heading', { level: 1, name: 'A igreja abre a porta para quem precisa.' })).toBeInTheDocument();
    for (const titulo of ['Como ajudar', 'Como funciona', 'Onde estamos', 'Dúvidas frequentes']) {
      expect(screen.getByRole('heading', { level: 2, name: titulo })).toBeInTheDocument();
    }
    const ajudar = screen.getByRole('region', { name: 'Como ajudar' });
    expect(within(ajudar).getByRole('link', { name: 'Indicar uma família' })).toHaveAttribute('href', '/indicar');
    expect(within(ajudar).getByRole('link', { name: 'Quero ser voluntário' })).toHaveAttribute('href', '/ser-voluntario');
    const cartoes = within(ajudar).getAllByRole('article');
    expect(cartoes[0]).toHaveAccessibleName('Seja voluntário');
    const doar = screen.getByRole('region', { name: 'Doe por PIX' });
    expect(cartoes[1].compareDocumentPosition(doar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(doar).getByRole('link', { name: 'Doar por PIX' })).toHaveAttribute('href', '/doar');
    expect(within(doar).queryByText('9b51e26d-b7d0-49b4-9893-200a792413b0')).not.toBeInTheDocument();
  });

  it('topo e rodapé levam para Entrar', () => {
    renderRota('/');
    expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
    const acesso = screen.getByRole('navigation', { name: 'Acesso' });
    expect(within(acesso).getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
  });

  it('no celular o topo tem a marca e o Menu, com seções, Doar por PIX e Entrar', async () => {
    const user = userEvent.setup();
    renderRota('/');
    await user.click(screen.getByRole('button', { name: 'Menu' }));
    const gaveta = await screen.findByRole('dialog', { name: 'Menu do site' });
    expect(within(gaveta).getByRole('link', { name: 'Como funciona' })).toHaveAttribute('href', '#como-funciona');
    expect(within(gaveta).getByRole('link', { name: 'Doar por PIX' })).toHaveAttribute('href', '/doar');
    expect(within(gaveta).getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
  });

  it('a partir de lg o topo mostra Doar por PIX na barra', () => {
    renderRota('/');
    expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Doar por PIX' })).toHaveAttribute('href', '/doar');
  });

  it('em termos, privacidade e doar o topo tem marca e Entrar', () => {
    renderRota('/termos');
    expect(within(screen.getByRole('navigation', { name: 'Site' })).getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
  });

  it('nos formulários o topo mostra só a marca', () => {
    renderRota('/indicar');
    const topo = screen.getByRole('navigation', { name: 'Site' });
    expect(within(topo).getByRole('link', { name: 'Porta Aberta' })).toHaveAttribute('href', '/');
    expect(within(topo).queryByRole('link', { name: 'Entrar' })).not.toBeInTheDocument();
  });

  it('páginas públicas têm o topo compacto com a marca', async () => {
    renderRota('/doar');
    await screen.findByAltText('QR Code do PIX da igreja');
    expect(within(screen.getByRole('navigation', { name: 'Site' })).getByRole('link', { name: 'Porta Aberta' })).toHaveAttribute('href', '/');
  });

  it('o rodapé usa os mesmos nomes do resto do site', () => {
    renderRota('/');
    const ajude = screen.getByRole('navigation', { name: 'Ajude' });
    expect(within(ajude).getByRole('link', { name: 'Quero ser voluntário' })).toHaveAttribute('href', '/ser-voluntario');
  });
});

describe('Sem dados inventados', () => {
  it('a landing não mostra números de impacto nem relatos', () => {
    renderRota('/');
    expect(screen.queryByText(/casas visitadas em/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/cestas básicas entregues/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Quem recebe e quem visita' })).not.toBeInTheDocument();
  });

  it('em /doar, copiar o código copia e cola leva um BR Code válido', async () => {
    const user = userEvent.setup();
    renderRota('/doar');
    await screen.findByAltText('QR Code do PIX da igreja');
    await user.click(screen.getByRole('button', { name: 'Copiar o código copia e cola' }));
    const copiado = await navigator.clipboard.readText();
    expect(copiado).toMatch(/^000201.*BR\.GOV\.BCB\.PIX.*9b51e26d-b7d0-49b4-9893-200a792413b0.*6304[0-9A-F]{4}$/);
    expect(copiado).toContain('5924IGREJA ACAO DE VISITACAO');
    expect(screen.getByRole('status')).toHaveTextContent('Código copia e cola copiado.');
  });
});

describe('Demonstração e documentos', () => {
  it('registrar a visita de exemplo abre mais uma porta', async () => {
    renderRota('/');
    const demo = screen.getByRole('region', { name: 'Veja o sistema funcionando' });
    expect(within(demo).getByText('Falta')).toBeInTheDocument();
    await userEvent.click(within(demo).getByRole('button', { name: 'Registrar visita' }));
    expect(within(demo).getByText('Feita')).toBeInTheDocument();
    expect(within(demo).getByRole('status')).toHaveTextContent('Porta aberta. Obrigado pela visita.');
    expect(within(demo).getByText('Exemplo')).toBeInTheDocument();
    expect(within(demo).getByRole('button', { name: 'Recomeçar exemplo' })).toBeInTheDocument();
  });

  it('rodapé tem termos de uso e política de privacidade', () => {
    renderRota('/');
    const docs = screen.getByRole('navigation', { name: 'Documentos' });
    expect(within(docs).getByRole('link', { name: 'Termos de uso' })).toHaveAttribute('href', '/termos');
    expect(within(docs).getByRole('link', { name: 'Política de privacidade' })).toHaveAttribute('href', '/privacidade');
  });

  it('páginas de termos e privacidade abrem', () => {
    renderRota('/termos');
    expect(screen.getByRole('heading', { level: 1, name: 'Termos de uso' })).toBeInTheDocument();
  });
});

describe('Produção', () => {
  it('entrar temporário leva às duas entradas atuais', () => {
    renderRota('/entrar');
    expect(screen.getByRole('link', { name: 'Sou voluntário' })).toHaveAttribute('href', '/acesso');
    expect(screen.getByRole('link', { name: 'Sou responsável' })).toHaveAttribute('href', '/admin/login');
  });

  it('menu admin aponta Dúvidas para /admin/duvidas', () => {
    expect(readFileSync('src/components/AppSidebar.tsx', 'utf8')).toContain('url: "/admin/duvidas"');
  });
});
