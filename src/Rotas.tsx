import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Esqueleto } from "@/componentes/Esqueleto";
import { Entrar } from "@/telas/app/Entrar";
import { NaoEncontrada } from "@/telas/NaoEncontrada";
import { Doar } from "@/telas/publico/Doar";
import { Duvidas } from "@/telas/publico/Duvidas";
import { IndicarFamilia } from "@/telas/publico/IndicarFamilia";
import { QueroSerVoluntario } from "@/telas/publico/QueroSerVoluntario";
import { Landing } from "@/telas/site/Landing";
import { LayoutSite } from "@/telas/site/LayoutSite";
import { Privacidade, Termos } from "@/telas/site/Legal";

const AreaApp = lazy(() => import("@/AreaApp"));

// Endereços do painel antigo: quem tem o link salvo cai na tela nova.
const REDIRECIONAMENTOS: [string, string][] = [
  ['/dashboard', '/app'],
  ['/pessoas', '/app/familias'],
  ['/voluntarios', '/app/voluntarios'],
  ['/grupos', '/app/grupos'],
  ['/lideres', '/app/grupos'],
  ['/alimentos', '/app/alimentos'],
  ['/cestas', '/app/cestas'],
  ['/visitas', '/app/visitas'],
  ['/registros', '/app/registros'],
  ['/perfil', '/app/perfil'],
  ['/admin/duvidas', '/app/duvidas'],
];

export function Rotas() {
  return (
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route element={<LayoutSite variante="pagina" />}>
          <Route path="/doar" element={<Doar />} />
          <Route path="/termos" element={<Termos />} />
          <Route path="/privacidade" element={<Privacidade />} />
        </Route>
        <Route element={<LayoutSite variante="formulario" />}>
          <Route path="/indicar" element={<IndicarFamilia />} />
          <Route path="/ser-voluntario" element={<QueroSerVoluntario />} />
          <Route path="/duvidas" element={<Duvidas />} />
        </Route>
        <Route path="/entrar" element={<Entrar />} />
        <Route path="/acesso" element={<Navigate to="/entrar" replace />} />
        <Route path="/minha-area" element={<Navigate to="/app" replace />} />
        <Route path="/app/*" element={<Suspense fallback={<Esqueleto rotulo="Carregando" />}><AreaApp /></Suspense>} />

        <Route path="/admin/login" element={<Navigate to="/entrar?como=responsavel" replace />} />
        {REDIRECIONAMENTOS.map(([antiga, nova]) => <Route key={antiga} path={antiga} element={<Navigate to={nova} replace />} />)}
        <Route path="*" element={<NaoEncontrada />} />
      </Routes>
  );
}
