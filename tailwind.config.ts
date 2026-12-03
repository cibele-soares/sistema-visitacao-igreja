import type { Config } from "tailwindcss";

export default {
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Atkinson Hyperlegible"', "system-ui", "sans-serif"],
        titulo: ["Lexend", '"Atkinson Hyperlegible"', "system-ui", "sans-serif"],
      },
      colors: {
        fundo: "var(--cor-fundo)",
        cartao: "var(--cor-cartao)",
        superficie: "var(--cor-superficie)",
        texto: "var(--cor-texto)",
        secundario: "var(--cor-secundario)",
        primaria: "var(--cor-primaria)",
        "sobre-primaria": "var(--cor-sobre-primaria)",
        destaque: "var(--cor-destaque)",
        acao: "var(--cor-acao)",
        "sobre-acao": "var(--cor-sobre-acao)",
        "destaque-texto": "var(--cor-destaque-texto)",
        borda: "var(--cor-borda)",
        foco: "var(--cor-foco)",
        casa: "var(--cor-casa)",
        sucesso: { DEFAULT: "var(--cor-sucesso)", fundo: "var(--cor-sucesso-fundo)" },
        alerta: { DEFAULT: "var(--cor-alerta)", fundo: "var(--cor-alerta-fundo)" },
        perigo: { DEFAULT: "var(--cor-perigo)", fundo: "var(--cor-perigo-fundo)" },
        info: { DEFAULT: "var(--cor-info)", fundo: "var(--cor-info-fundo)" },
      },
      fontSize: {
        apoio: ["1rem", { lineHeight: "1.5" }],
        corpo: ["1.125rem", { lineHeight: "1.5" }],
        titulo: ["1.25rem", { lineHeight: "1.3", fontWeight: "600" }],
        secao: ["1.375rem", { lineHeight: "1.27", fontWeight: "600" }],
        tela: ["1.75rem", { lineHeight: "1.21", fontWeight: "600" }],
      },
      minHeight: { toque: "56px", escolha: "72px" },
      spacing: { tela: "20px" },
      borderRadius: {
        botao: "4px",
        cartao: "4px",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.4s ease-out",
      },
    },
  },
  plugins: [],
} satisfies Config;
