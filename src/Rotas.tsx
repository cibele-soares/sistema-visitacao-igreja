import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { EntrarTemporario } from "@/telas/EntrarTemporario";
import { NaoEncontrada } from "@/telas/NaoEncontrada";
import { Doar } from "@/telas/publico/Doar";
import { Duvidas } from "@/telas/publico/Duvidas";
import { IndicarFamilia } from "@/telas/publico/IndicarFamilia";
import { QueroSerVoluntario } from "@/telas/publico/QueroSerVoluntario";
import { Landing } from "@/telas/site/Landing";
import { LayoutSite } from "@/telas/site/LayoutSite";
import { Privacidade, Termos } from "@/telas/site/Legal";

const AdminLoginPage = lazy(() => import("./pages/AdminLoginPage"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const PessoasPage = lazy(() => import("./pages/PessoasPage"));
const VoluntariosPage = lazy(() => import("./pages/VoluntariosPage"));
const AlimentosPage = lazy(() => import("./pages/AlimentosPage"));
const GruposPage = lazy(() => import("./pages/GruposPage"));
const LideresPage = lazy(() => import("./pages/LideresPage"));
const VisitasPage = lazy(() => import("./pages/VisitasPage"));
const CestasPage = lazy(() => import("./pages/CestasPage"));
const RegistrosPage = lazy(() => import("./pages/RegistrosPage"));
const DuvidasPage = lazy(() => import("./pages/DuvidasPage"));
const VoluntarioLoginPage = lazy(() => import("./pages/VoluntarioLoginPage"));
const VoluntarioAreaPage = lazy(() => import("./pages/VoluntarioAreaPage"));
const MeuPerfilPage = lazy(() => import("./pages/MeuPerfilPage"));

function LoadingPage() {
  return <div className="min-h-screen grid place-items-center"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
}

function AdminPage({ children }: { children: React.ReactNode }) {
  return <ProtectedRoute><AppLayout>{children}</AppLayout></ProtectedRoute>;
}

export function Rotas() {
  return (
    <Suspense fallback={<LoadingPage />}>
      <Routes>
        {/* Site público: import direto, é o primeiro carregamento */}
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
        <Route path="/entrar" element={<EntrarTemporario />} />

        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/dashboard" element={<AdminPage><Dashboard /></AdminPage>} />
        <Route path="/pessoas" element={<AdminPage><PessoasPage /></AdminPage>} />
        <Route path="/voluntarios" element={<AdminPage><VoluntariosPage /></AdminPage>} />
        <Route path="/alimentos" element={<AdminPage><AlimentosPage /></AdminPage>} />
        <Route path="/grupos" element={<AdminPage><GruposPage /></AdminPage>} />
        <Route path="/lideres" element={<AdminPage><LideresPage /></AdminPage>} />
        <Route path="/visitas" element={<AdminPage><VisitasPage /></AdminPage>} />
        <Route path="/cestas" element={<AdminPage><CestasPage /></AdminPage>} />
        <Route path="/registros" element={<AdminPage><RegistrosPage /></AdminPage>} />
        <Route path="/admin/duvidas" element={<AdminPage><DuvidasPage /></AdminPage>} />
        <Route path="/perfil" element={<AdminPage><MeuPerfilPage /></AdminPage>} />
        <Route path="/acesso" element={<VoluntarioLoginPage />} />
        <Route path="/minha-area" element={<VoluntarioAreaPage />} />
        <Route path="*" element={<NaoEncontrada />} />
      </Routes>
    </Suspense>
  );
}
