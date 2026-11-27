import { readFileSync } from 'node:fs';

// Lê os tokens do index.css de verdade: se alguém trocar uma cor e quebrar o contraste, este teste acusa.
// Caminho relativo à raiz do projeto: no ambiente jsdom do Vitest, new URL(import.meta.url) não é de esquema file.
const css = readFileSync('src/index.css', 'utf8');
const cor = (nome: string) => {
  const m = css.match(new RegExp(`--cor-${nome}:\\s*(#[0-9A-Fa-f]{6})`));
  if (!m) throw new Error(`token --cor-${nome} não encontrado`);
  return m[1];
};

function luminancia(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: string, b: string) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const TEXTO: [string, string][] = [
  ['texto', 'fundo'], ['texto', 'cartao'], ['secundario', 'fundo'], ['secundario', 'superficie'],
  ['primaria', 'fundo'], ['sobre-primaria', 'primaria'], ['sobre-acao', 'acao'],
  ['destaque-texto', 'fundo'], ['sobre-primaria', 'casa'], ['foco', 'fundo'],
  ['sucesso', 'sucesso-fundo'], ['alerta', 'alerta-fundo'], ['perigo', 'perigo-fundo'], ['info', 'info-fundo'],
];

const NAO_TEXTO: [string, string][] = [['destaque', 'primaria'], ['destaque', 'casa'], ['foco', 'fundo']];

describe('Contraste dos tokens', () => {
  it.each(TEXTO)('%s sobre %s tem pelo menos 4,5:1', (frente, fundo) => {
    expect(contraste(cor(frente), cor(fundo))).toBeGreaterThanOrEqual(4.5);
  });
  it('borda tem pelo menos 3:1 sobre o fundo', () => {
    expect(contraste(cor('borda'), cor('fundo'))).toBeGreaterThanOrEqual(3);
  });
  it.each(NAO_TEXTO)('%s sobre %s tem pelo menos 3:1 (foco e bordas)', (frente, fundo) => {
    expect(contraste(cor(frente), cor(fundo))).toBeGreaterThanOrEqual(3);
  });
  it('a paleta é a do Porta Aberta', () => {
    expect(cor('primaria')).toBe('#0F4C5C');
    expect(cor('destaque')).toBe('#E07A2E');
  });
});
