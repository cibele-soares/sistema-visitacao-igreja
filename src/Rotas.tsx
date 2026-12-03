import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Pagina } from "@/componentes/Pagina";
import { AreaVoluntarioProvider } from "@/dados/voluntario/AreaVoluntario";
import { Entrar } from "@/telas/app/Entrar";
import { RequerPapel } from "@/telas/app/Guardas";
import { LayoutApp } from "@/telas/app/LayoutApp";
import { PerfilVoluntario } from "@/telas/app/PerfilVoluntario";
import { NaoEncontrada } from "@/telas/NaoEncontrada";
import { Doar } from "@/telas/publico/Doar";
import { Duvidas } from "@/telas/publico/Duvidas";
import { IndicarFamilia } from "@/telas/publico/IndicarFamilia";
import { QueroSerVoluntario } from "@/telas/publico/QueroSerVoluntario";
import { Landing } from "@/telas/site/Landing";
import { LayoutSite } from "@/telas/site/LayoutSite";
import { Privacidade, Termos } from "@/telas/site/Legal";
import { DetalheVisita } from "@/telas/voluntario/DetalheVisita";
import { InicioVoluntario } from "@/telas/voluntario/InicioVoluntario";
import { MinhasVisitas } from "@/telas/voluntario/MinhasVisitas";
import { RegistrarVisita, VisitaRegistrada } from "@/telas/voluntario/RegistrarVisita";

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
const MeuPerfilPage = lazy(() => import("./pages/MeuPerfilPage"));

function LoadingPage() {
  return <div className="min-h-screen grid place-items-center"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
}

// Provisório: as Tarefas 4 e 5 trocam estas páginas pelas telas de verdade.
function EmBreve({ titulo }: { titulo: string }) {
  return <Pagina titulo={titulo}><p className="text-corpo">Em breve.</p></Pagina>;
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
        <Route path="/entrar" element={<Entrar />} />
        <Route path="/acesso" element={<Navigate to="/entrar" replace />} />
        <Route path="/minha-area" element={<Navigate to="/app" replace />} />
        <Route path="/app" element={<AreaVoluntarioProvider><LayoutApp /></AreaVoluntarioProvider>}>
          <Route index element={<InicioVoluntario />} />
          <Route path="visitas" element={<MinhasVisitas />} />
          <Route path="visitas/:id" element={<DetalheVisita />} />
          <Route path="visitas/:id/registrar" element={<RegistrarVisita />} />
          <Route path="visitas/:id/registrada" element={<VisitaRegistrada />} />
          <Route path="grupo" element={<EmBreve titulo="Grupo" />} />
          <Route element={<RequerPapel papeis={["alimentos"]} />}>
            <Route path="alimentos" element={<EmBreve titulo="Alimentos" />} />
            <Route path="alimentos/novo" element={<EmBreve titulo="Novo alimento" />} />
          </Route>
          <Route path="perfil" element={<PerfilVoluntario />} />
        </Route>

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
        <Route path="*" element={<NaoEncontrada />} />
      </Routes>
    </Suspense>
  );
}
