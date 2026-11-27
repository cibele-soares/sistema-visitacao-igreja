import { type Icon } from '@/componentes/icones';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';

type Variante = 'primario' | 'destaque' | 'secundario';

const estilos: Record<Variante, string> = {
  primario: 'bg-primaria text-sobre-primaria border-primaria',
  destaque: 'bg-acao text-sobre-acao border-acao',
  secundario: 'bg-cartao text-primaria border-primaria',
};

const base =
  'flex min-h-toque w-full items-center justify-center gap-3 rounded-botao border-2 px-5 py-3 text-center text-corpo font-bold no-underline';

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children: ReactNode;
  icone?: Icon;
  variante?: Variante;
  para?: string;
  href?: string;
}

export function BotaoPrincipal({ children, icone: Icone, variante = 'primario', para, href, className = '', type = 'button', ...rest }: Props) {
  const classes = `${base} ${estilos[variante]} ${className}`;
  const conteudo = (
    <>
      {Icone && <Icone className="h-6 w-6 shrink-0" aria-hidden="true" />}
      <span>{children}</span>
    </>
  );
  if (para) return <Link to={para} className={classes}>{conteudo}</Link>;
  if (href) return <a href={href} className={classes} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">{conteudo}</a>;
  return (
    <button type={type} className={classes} {...rest}>
      {conteudo}
    </button>
  );
}
