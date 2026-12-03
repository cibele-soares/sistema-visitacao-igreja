import { useAreaVoluntario } from '@/dados/voluntario/AreaVoluntario';
import type { Papeis } from '@/dados/papeis';

export interface Sessao {
  perfil: 'voluntario' | 'responsavel' | null;
  papeis: Papeis;
  nome: string;
  sair: () => Promise<void>;
}

// PR 2: só o voluntário. O PR 3 acrescenta o responsável neste mesmo hook.
// Só vale dentro do AreaVoluntarioProvider (que já manda para /entrar sem token).
export function useSessao(): Sessao {
  const { area, acoes } = useAreaVoluntario();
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
