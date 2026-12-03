import { Navigate, Outlet } from 'react-router-dom';
import type { Papel } from '@/dados/papeis';
import { useSessao } from '@/dados/sessao';

// Basta ter um dos papéis da lista.
export function RequerPapel({ papeis }: { papeis: Papel[] }) {
  const { papeis: meus } = useSessao();
  return papeis.some((p) => meus[p]) ? <Outlet /> : <Navigate to="/app" replace />;
}
