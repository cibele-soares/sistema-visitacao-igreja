import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";
import { configure } from "@testing-library/react";
import { MotionGlobalConfig } from "motion/react";

// A área /app é carregada sob demanda: o primeiro teste que a abre espera o módulo chegar.
configure({ asyncUtilTimeout: 5000 });

// Nos testes as animações terminam na hora: sem elemento "saindo" duplicado na tela.
MotionGlobalConfig.skipAnimations = true;

// Sem VITE_SUPABASE_URL nos testes o client.ts falha na importação.
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: vi.fn(),
    from: vi.fn(() => ({ insert: vi.fn().mockResolvedValue({ error: null }) })),
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      signInWithPassword: vi.fn(),
      signOut: vi.fn().mockResolvedValue({ error: null }),
      updateUser: vi.fn().mockResolvedValue({ data: {}, error: null }),
    },
    channel: vi.fn(() => {
      const canal: { on: unknown; subscribe: unknown } = { on: null, subscribe: null };
      canal.on = vi.fn(() => canal);
      canal.subscribe = vi.fn(() => canal);
      return canal;
    }),
    removeChannel: vi.fn().mockResolvedValue("ok"),
  },
}));

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});

// jsdom não calcula `transform` nem tem captura de ponteiro; o vaul usa os dois ao arrastar/soltar.
const estiloOriginal = window.getComputedStyle.bind(window);
window.getComputedStyle = (el, pseudo) => {
  const estilo = estiloOriginal(el, pseudo);
  if (!estilo.transform) Object.defineProperty(estilo, "transform", { value: "none" });
  return estilo;
};
Element.prototype.setPointerCapture ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};

// O axe confere o rótulo dos botões num canvas, que o jsdom não tem (e escreve erro no console). A regra de contraste está desligada nos testes.
HTMLCanvasElement.prototype.getContext = (() => null) as unknown as HTMLCanvasElement['getContext'];
