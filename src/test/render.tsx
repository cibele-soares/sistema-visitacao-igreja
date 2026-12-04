import { beforeAll, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { MemoryRouter } from "react-router-dom";
import { Rotas } from "@/Rotas";
import { AuthProvider } from "@/context/AuthContext";
import { salvarSessaoVoluntario } from "@/dados/voluntario/sessao";
import { supabase } from "@/integrations/supabase/client";
import { instalarBancoFalso, type Tabelas } from "@/test/area-responsavel";
import { LetraProvider } from "@/util/letra";

// A área /app é carregada sob demanda; carrega uma vez antes dos testes, fora do tempo de cada um.
beforeAll(() => import("@/AreaApp"), 60_000);

// Sempre com AuthProvider. Com tokenVoluntario, entra já como voluntário; com responsavel, já logado como admin no banco falso.
export function renderRota(rota: string, opcoes: { tokenVoluntario?: string; responsavel?: Tabelas } = {}) {
  if (opcoes.tokenVoluntario) salvarSessaoVoluntario(opcoes.tokenVoluntario, new Date(Date.now() + 3600_000).toISOString());
  // Sem `responsavel` a sessão do Auth começa vazia (o banco falso de um teste anterior deixaria a do admin).
  const banco = opcoes.responsavel
    ? instalarBancoFalso(opcoes.responsavel)
    : (vi.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: null }, error: null }), undefined);
  return {
    banco,
    ...render(
      <MotionConfig reducedMotion="user">
        <MemoryRouter initialEntries={[rota]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <AuthProvider>
            <LetraProvider>
              <Rotas />
            </LetraProvider>
          </AuthProvider>
        </MemoryRouter>
      </MotionConfig>,
    ),
  };
}

// O AuthProvider lê a sessão ao montar; teste síncrono espera isso terminar para não atualizar estado fora do act().
export const sessaoPronta = () => act(async () => {});
