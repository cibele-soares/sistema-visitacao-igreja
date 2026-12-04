// Gera src/componentes/icones.tsx só com o peso "bold" dos ícones Phosphor usados no app.
// Motivo: cada ícone do pacote traz os 6 pesos (~2,6 kB cada); usamos só um.
// Rodar depois de importar um ícone novo de '@/componentes/icones':  npm run icones
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const DEFS = join(RAIZ, 'node_modules/@phosphor-icons/react/dist/defs');
const SAIDA = join(RAIZ, 'src/componentes/icones.tsx');

function arquivos(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? arquivos(p) : /\.tsx?$/.test(n) ? [p] : [];
  });
}

const usados = new Set();
for (const arq of arquivos(join(RAIZ, 'src'))) {
  if (arq === SAIDA) continue;
  for (const m of readFileSync(arq, 'utf8').matchAll(/import \{([^}]*)\} from '@\/componentes\/icones'/g)) {
    for (const nome of m[1].split(',').map((s) => s.trim()).filter(Boolean)) {
      if (!nome.startsWith('type ')) usados.add(nome);
    }
  }
}

const linhas = [...usados].sort().map((nome) => {
  const fonte = readFileSync(join(DEFS, `${nome}.es.js`), 'utf8');
  const bold = fonte.slice(fonte.indexOf('"bold"'), fonte.indexOf('"duotone"'));
  const tags = [...bold.matchAll(/createElement\(\s*"(\w+)"/g)].map((m) => m[1]);
  if (tags.length === 0 || tags.some((t) => t !== 'path')) {
    throw new Error(`${nome}: o peso bold usa <${tags.join(', ')}>; o gerador só sabe copiar <path>.`);
  }
  const caminhos = [...bold.matchAll(/\bd: "([^"]+)"/g)].map((m) => JSON.stringify(m[1]));
  return `export const ${nome} = criar([${caminhos.join(', ')}]);`;
});

writeFileSync(
  SAIDA,
  `// Gerado por scripts/gerar-icones.mjs (Phosphor Icons, peso bold, licença MIT). Não edite à mão: rode \`npm run icones\`.
import type { ComponentType, SVGProps } from 'react';

export type Icon = ComponentType<SVGProps<SVGSVGElement>>;

function criar(caminhos: string[]): Icon {
  return function Icone(props: SVGProps<SVGSVGElement>) {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 256 256" fill="currentColor" {...props}>
        {caminhos.map((d) => <path key={d} d={d} />)}
      </svg>
    );
  };
}

${linhas.join('\n')}
`,
);
console.log(`icones.tsx: ${linhas.length} ícones`);
