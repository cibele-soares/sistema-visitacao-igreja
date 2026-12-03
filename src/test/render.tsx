import { render } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { MemoryRouter } from "react-router-dom";
import { Rotas } from "@/Rotas";
import { salvarSessaoVoluntario } from "@/dados/voluntario/sessao";
import { LetraProvider } from "@/util/letra";

// Sem Auth e AppData: as rotas públicas não usam. Com tokenVoluntario, entra já com sessão.
export function renderRota(rota: string, opcoes: { tokenVoluntario?: string } = {}) {
  if (opcoes.tokenVoluntario) salvarSessaoVoluntario(opcoes.tokenVoluntario, new Date(Date.now() + 3600_000).toISOString());
  return render(
    <MotionConfig reducedMotion="user">
      <MemoryRouter initialEntries={[rota]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <LetraProvider>
          <Rotas />
        </LetraProvider>
      </MemoryRouter>
    </MotionConfig>,
  );
}
