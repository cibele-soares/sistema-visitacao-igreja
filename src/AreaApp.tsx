import { Route, Routes } from "react-router-dom";
import { AreaDaSessao } from "@/dados/sessao";
import { RequerPapel } from "@/telas/app/Guardas";
import { LayoutApp } from "@/telas/app/LayoutApp";
import { PerfilVoluntario } from "@/telas/app/PerfilVoluntario";
import { PorPapel } from "@/telas/app/PorPapel";
import { MaisRegistros } from "@/telas/responsavel/MaisRegistros";
import { AlimentosIntranet } from "@/telas/intranet/AlimentosIntranet";
import { Cestas } from "@/telas/intranet/Cestas";
import { Familias } from "@/telas/intranet/Familias";
import { Grupos } from "@/telas/intranet/Grupos";
import { RegistroIntranet } from "@/telas/intranet/RegistroIntranet";
import { Voluntarios } from "@/telas/intranet/Voluntarios";
import { Hoje } from "@/telas/responsavel/Hoje";
import { MaisDuvidas } from "@/telas/responsavel/MaisDuvidas";
import { MaisPerfil } from "@/telas/responsavel/MaisPerfil";
import { NovaVisita } from "@/telas/responsavel/NovaVisita";
import { Pedidos } from "@/telas/responsavel/Pedidos";
import { VisitasResponsavel } from "@/telas/responsavel/VisitasResponsavel";
import { Alimentos } from "@/telas/voluntario/Alimentos";
import { DetalheVisita } from "@/telas/voluntario/DetalheVisita";
import { InicioVoluntario } from "@/telas/voluntario/InicioVoluntario";
import { MeuGrupo } from "@/telas/voluntario/MeuGrupo";
import { MinhasVisitas } from "@/telas/voluntario/MinhasVisitas";
import { NovoAlimento } from "@/telas/voluntario/NovoAlimento";
import { RegistrarVisita, VisitaRegistrada } from "@/telas/voluntario/RegistrarVisita";
import { NaoEncontrada } from "@/telas/NaoEncontrada";

// Tudo que fica atrás do login: carrega só quando alguém abre /app (o site público não baixa essas telas).
export default function AreaApp() {
  return (
    <Routes>
        <Route path="/" element={<AreaDaSessao><LayoutApp /></AreaDaSessao>}>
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
            <Route path="alimentos" element={<PorPapel voluntario={<Alimentos />} responsavel={<AlimentosIntranet />} />} />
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
            <Route path="duvidas" element={<MaisDuvidas />} />
            <Route path="registros" element={<MaisRegistros />} />
            <Route path="registros/:id" element={<RegistroIntranet />} />
          </Route>
        </Route>

      <Route path="*" element={<NaoEncontrada />} />
    </Routes>
  );
}
