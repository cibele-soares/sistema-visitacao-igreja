export const NOME_SISTEMA = 'Porta Aberta';

// Porta entreaberta: a folha em petróleo escuro e a luz laranja saindo pela fresta.
export function Marca({ claro = false }: { claro?: boolean }) {
  return (
    <span className="flex items-center gap-2 font-titulo text-titulo">
      <svg viewBox="0 0 32 32" className="h-9 w-9 shrink-0" aria-hidden="true" focusable="false">
        <rect width="32" height="32" rx="4" fill="var(--cor-primaria)" />
        <rect x="9" y="6" width="14" height="22" fill="var(--cor-destaque)" />
        <path d="M9 6L18 8.5V28H9Z" fill="var(--cor-casa)" />
        <rect x="15" y="17" width="2" height="2" fill="var(--cor-destaque)" />
      </svg>
      <span className={claro ? 'text-sobre-primaria' : 'text-texto'}>{NOME_SISTEMA}</span>
    </span>
  );
}
