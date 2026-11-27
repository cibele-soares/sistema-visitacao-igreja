import { NavLink } from 'react-router-dom';

export const ABAS_PESSOAS = [
  { rotulo: 'Famílias', para: '/app/familias' },
  { rotulo: 'Voluntários', para: '/app/voluntarios' },
  { rotulo: 'Grupos', para: '/app/grupos' },
];

export const ABAS_ESTOQUE = [
  { rotulo: 'Alimentos', para: '/app/alimentos' },
  { rotulo: 'Cestas', para: '/app/cestas' },
];

// Abas em forma de links: cada aba tem endereço próprio e o NavLink marca aria-current="page".
export function AbasSecao({ rotulo, itens }: { rotulo: string; itens: { rotulo: string; para: string }[] }) {
  return (
    <nav aria-label={rotulo}>
      <ul className="flex gap-1 overflow-x-auto border-b-2 border-borda">
        {itens.map(({ rotulo: r, para }) => (
          <li key={para}>
            <NavLink
              to={para}
              end
              className={({ isActive }) =>
                `-mb-[2px] flex min-h-toque items-center whitespace-nowrap border-b-4 px-4 text-corpo font-bold ${
                  isActive ? 'border-destaque text-texto' : 'border-transparent text-primaria'
                }`
              }
            >
              {r}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
