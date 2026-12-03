import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AreaDaSessao } from "@/dados/sessao";
import { Pagina } from "@/componentes/Pagina";
import { Entrar } from "@/telas/app/Entrar";
import { RequerPapel } from "@/telas/app/Guardas";
import { LayoutApp } from "@/telas/app/LayoutApp";
import { PerfilVoluntario } from "@/telas/app/PerfilVoluntario";
import { PorPapel } from "@/telas/app/PorPapel";
import { MaisRegistros } from "@/telas/responsavel/MaisRegistros";
import { Cestas } from "@/telas/intranet/Cestas";
import { Familias } from "@/telas/intranet/Familias";
import { Grupos } from "@/telas/intranet/Grupos";
import { RegistroIntranet } from "@/telas/intranet/RegistroIntranet";
import { Voluntarios } from "@/telas/intranet/Voluntarios";
import { Hoje } from "@/telas/responsavel/Hoje";
import { MaisPerfil } from "@/telas/responsavel/MaisPerfil";
import { NovaVisita } from "@/telas/responsavel/NovaVisita";
import { Pedidos } from "@/telas/responsavel/Pedidos";
import { VisitasResponsavel } from "@/telas/responsavel/VisitasResponsavel";
import { NaoEncontrada } from "@/telas/NaoEncontrada";
import { Doar } from "@/telas/publico/Doar";
import { Duvidas } from "@/telas/publico/Duvidas";
import { IndicarFamilia } from "@/telas/publico/IndicarFamilia";
import { QueroSerVoluntario } from "@/telas/publico/QueroSerVoluntario";
import { Landing } from "@/telas/site/Landing";
import { LayoutSite } from "@/telas/site/LayoutSite";
import { Privacidade, Termos } from "@/telas/site/Legal";
import { Alimentos } from "@/telas/voluntario/Alimentos";
import { DetalheVisita } from "@/telas/voluntario/DetalheVisita";
import { InicioVoluntario } from "@/telas/voluntario/InicioVoluntario";
import { MeuGrupo } from "@/telas/voluntario/MeuGrupo";
import { MinhasVisitas } from "@/telas/voluntario/MinhasVisitas";
import { NovoAlimento } from "@/telas/voluntario/NovoAlimento";
import { RegistrarVisita, VisitaRegistrada } from "@/telas/voluntario/RegistrarVisita";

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

// Até as telas do responsável chegarem (tarefas seguintes do PR 3), cada endereço mostra só o título.
const Titulo = ({ t }: { t: string }) => <Pagina titulo={t}><p className="text-corpo text-secundario">Em breve.</p></Pagina>;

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
        <Route path="/entrar" element={<Entrar />} />
        <Route path="/acesso" element={<Navigate to="/entrar" replace />} />
        <Route path="/minha-area" element={<Navigate to="/app" replace />} />
        <Route path="/app" element={<AreaDaSessao><LayoutApp /></AreaDaSessao>}>
          <Route index element={<PorPapel voluntario={<InicioVoluntario />} responsavel={<Hoje />} />} />
          <Route path="visitas" element={<PorPapel voluntario={<MinhasVisitas />} responsavel={<VisitasResponsavel />} />} />
          <Route path="visitas/:id" element={<DetalheVisita />} />
          <Route path="perfil" element={<PorPapel voluntario={<PerfilVoluntario />} responsavel={<MaisPerfil />} />} />
          <Route element={<RequerPapel papeis={["voluntario"]} />}>
            <Route path="visitas/:id/registrar" element={<RegistrarVisita />} />
            <Route path="visitas/:id/registrada" element={<VisitaRegistrada />} />
            <Route path="grupo" element={<MeuGrupo />} />
          </Route>
          <Route element={<RequerPapel papeis={["alimentos", "responsavel"]} />}>
            <Route path="alimentos" element={<PorPapel voluntario={<Alimentos />} responsavel={<Titulo t="Estoque" />} />} />
          </Route>
          <Route element={<RequerPapel papeis={["alimentos"]} />}>
            <Route path="alimentos/novo" element={<NovoAlimento />} />
          </Route>
          <Route element={<RequerPapel papeis={["responsavel"]} />}>
            <Route path="pedidos" element={<Pedidos />} />
            <Route path="visitas/nova" element={<NovaVisita />} />
            <Route path="familias" element={<Familias />} />
            <Route path="voluntarios" element={<Voluntarios />} />
            <Route path="grupos" element={<Grupos />} />
            <Route path="cestas" element={<Cestas />} />
            <Route path="duvidas" element={<Titulo t="Dúvidas" />} />
            <Route path="registros" element={<MaisRegistros />} />
            <Route path="registros/:id" element={<RegistroIntranet />} />
          </Route>
        </Route>

        <Route path="/admin/login" element={<Navigate to="/entrar?como=responsavel" replace />} />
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
