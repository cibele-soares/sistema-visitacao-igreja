import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        sans: ['"Atkinson Hyperlegible"', "system-ui", "sans-serif"],
        titulo: ["Lexend", '"Atkinson Hyperlegible"', "system-ui", "sans-serif"],
        serif: ["'Merriweather'", "Georgia", "serif"],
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
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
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
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.4s ease-out",
      },
    },
  },
  plugins: [animate],
} satisfies Config;
