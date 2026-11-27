import { render } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { MemoryRouter } from "react-router-dom";
import { Rotas } from "@/Rotas";
import { LetraProvider } from "@/util/letra";

// Sem Auth e AppData: as rotas públicas não usam.
export function renderRota(rota: string) {
  return render(
    <MotionConfig reducedMotion="user">
      <MemoryRouter initialEntries={[rota]}>
        <LetraProvider>
          <Rotas />
        </LetraProvider>
      </MemoryRouter>
    </MotionConfig>,
  );
}
