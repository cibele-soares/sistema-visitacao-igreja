import { useRef, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { Esqueleto } from '@/componentes/Esqueleto';
import { useAuth } from '@/context/AuthContext';
import type { Papeis } from '@/dados/papeis';
import { AreaResponsavelProvider, useAreaResponsavelSeHouver } from '@/dados/responsavel/AreaResponsavel';
import { AreaVoluntarioProvider, useAreaVoluntarioSeHouver } from '@/dados/voluntario/AreaVoluntario';

export interface Sessao {
  perfil: 'voluntario' | 'responsavel' | null;
  papeis: Papeis;
  nome: string;
  sair: () => Promise<void>;
}

// Quem está logado como admin é responsável; o resto é voluntário (que sem código volta para /entrar).
export function AreaDaSessao({ children }: { children: ReactNode }) {
  const { isAdmin, loading } = useAuth();
  // Quem era responsável e perdeu a sessão (venceu, ou saiu em outra aba) volta para a entrada do responsável.
  const foiResponsavel = useRef(false);
  if (isAdmin) foiResponsavel.current = true;
  if (loading) return <Esqueleto rotulo="Carregando" />;
  if (!isAdmin && foiResponsavel.current) return <Navigate to="/entrar?como=responsavel" replace />;
  return isAdmin
    ? <AreaResponsavelProvider>{children}</AreaResponsavelProvider>
    : <AreaVoluntarioProvider>{children}</AreaVoluntarioProvider>;
}

// Só vale dentro do AreaDaSessao.
export function useSessao(): Sessao {
  const { perfil, signOut } = useAuth();
  const responsavel = useAreaResponsavelSeHouver();
  const voluntario = useAreaVoluntarioSeHouver();
  if (responsavel) {
    return {
      perfil: 'responsavel',
      papeis: { responsavel: true, voluntario: false, lider: false, alimentos: false },
      nome: perfil?.nome ?? '',
      sair: signOut,
    };
  }
  if (!voluntario) throw new Error('useSessao fora do AreaDaSessao');
  const { area, acoes } = voluntario;
  return {
    perfil: 'voluntario',
    papeis: {
      voluntario: true,
      lider: area.grupos.some((g) => g.liderId === area.voluntario.id),
      alimentos: area.voluntario.controlaAlimentos,
      responsavel: false,
    },
    nome: area.voluntario.nome,
    sair: acoes.sair,
  };
}
