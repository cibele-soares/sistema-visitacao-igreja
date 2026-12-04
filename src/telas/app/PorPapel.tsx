import type { ReactNode } from 'react';
import { useSessao } from '@/dados/sessao';

// Mesmo endereço, tela diferente para quem é voluntário e para quem é responsável.
export function PorPapel({ voluntario, responsavel }: { voluntario: ReactNode; responsavel: ReactNode }) {
  return <>{useSessao().perfil === 'responsavel' ? responsavel : voluntario}</>;
}
