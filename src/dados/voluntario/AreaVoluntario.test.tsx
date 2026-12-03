import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { areaJson } from "@/test/area-voluntario";
import { hojeISO } from "@/util/datas";
import { AreaVoluntarioProvider, useAreaVoluntario } from "./AreaVoluntario";
import { salvarSessaoVoluntario } from "./sessao";

const rpc = vi.mocked(supabase.rpc) as unknown as ReturnType<typeof vi.fn>;
const alimentos = { podeControlarAlimentos: true, meusAlimentos: [] };

function Tela() {
  const { area, acoes } = useAreaVoluntario();
  return (
    <div>
      <p>Olá {area.voluntario.nome}</p>
      <p>feitas {area.visitas.filter((v) => v.status === "feita").length}</p>
      <button onClick={() => acoes.registrarVisita("vis1", { cestaEntregue: true, relato: "ok", pedidoOracao: "paz" }).catch(() => {})}>registrar</button>
    </div>
  );
}
function Entrar() {
  const { state } = useLocation();
  return <p>entrar: {state?.aviso}</p>;
}
function montar() {
  return render(
    <MemoryRouter initialEntries={["/area"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/area" element={<AreaVoluntarioProvider><Tela /></AreaVoluntarioProvider>} />
        <Route path="/entrar" element={<Entrar />} />
      </Routes>
    </MemoryRouter>,
  );
}
function responder(extra: (nome: string) => unknown = () => undefined) {
  rpc.mockImplementation(async (nome: string) => {
    const r = extra(nome);
    if (r !== undefined) return r;
    return { data: nome === "voluntario_area" ? areaJson() : alimentos, error: null };
  });
}
const logar = () => salvarSessaoVoluntario("tok", new Date(Date.now() + 60000).toISOString());

describe("AreaVoluntarioProvider", () => {
  beforeEach(() => { sessionStorage.clear(); rpc.mockReset(); });

  it("sem token vai para /entrar", () => {
    montar();
    expect(screen.getByText(/entrar:/)).toBeInTheDocument();
  });

  it("com token mostra o esqueleto e depois os dados", async () => {
    logar();
    responder();
    montar();
    expect(screen.getByText(/Carregando suas visitas/)).toBeInTheDocument();
    expect(await screen.findByText("Olá Ana Lima")).toBeInTheDocument();
  });

  it("registrarVisita chama a RPC e atualiza a área", async () => {
    logar();
    const nova = areaJson();
    (nova.visitas[0] as Record<string, unknown>).realizada = true;
    responder((n) => (n === "voluntario_finalizar_visita" ? { data: nova, error: null } : undefined));
    montar();
    (await screen.findByText("registrar")).click();
    expect(await screen.findByText("feitas 2")).toBeInTheDocument();
    expect(rpc).toHaveBeenCalledWith("voluntario_finalizar_visita", {
      p_token: "tok", p_visita_id: "vis1", p_data_visita: hojeISO(), p_observacoes: "ok", p_pedido_oracao: "paz", p_cesta_entregue: true,
    });
  });

  it("sem token nunca logado vai para /entrar sem aviso", () => {
    montar();
    expect(screen.getByText("entrar:")).toBeInTheDocument();
  });

  it("token já vencido no aparelho vai para /entrar com aviso", () => {
    salvarSessaoVoluntario("tok", new Date(Date.now() - 1000).toISOString());
    montar();
    expect(screen.getByText("entrar: Sua sessão terminou. Digite o código de novo.")).toBeInTheDocument();
  });

  it("falha ao carregar mostra frase fixa, não o erro cru", async () => {
    logar();
    responder(() => ({ data: null, error: { message: "boom interno" } }));
    montar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar suas visitas. Confira a internet e tente de novo.");
    expect(screen.queryByText(/boom interno/)).toBeNull();
    expect(screen.getByRole("link", { name: "Entrar de novo" })).toBeInTheDocument();
  });

  it("sessão expirada leva a /entrar com aviso", async () => {
    logar();
    responder((n) => (n === "voluntario_finalizar_visita" ? { data: null, error: { message: "Sessão inválida ou expirada" } } : undefined));
    montar();
    (await screen.findByText("registrar")).click();
    expect(await screen.findByText("entrar: Sua sessão terminou. Digite o código de novo.")).toBeInTheDocument();
    expect(sessionStorage.getItem("voluntario_session_token")).toBeNull();
  });
});

describe("AreaVoluntarioProvider entre rotas", () => {
  it("navegar entre duas rotas de /app carrega a área uma vez só", async () => {
    sessionStorage.clear(); rpc.mockReset();
    logar();
    responder();
    function Ir() {
      const { pathname } = useLocation();
      return <a href="#x" onClick={(e) => { e.preventDefault(); nav("/app/b"); }}>{pathname}</a>;
    }
    let nav: (p: string) => void = () => {};
    function Guarda() { nav = useNavigate(); return null; }
    render(
      <MemoryRouter initialEntries={["/app/a"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Guarda />
        <AreaVoluntarioProvider><Ir /></AreaVoluntarioProvider>
      </MemoryRouter>,
    );
    await screen.findByText("/app/a");
    await userEvent.click(screen.getByText("/app/a"));
    expect(await screen.findByText("/app/b")).toBeInTheDocument();
    expect(rpc.mock.calls.filter((c) => c[0] === "voluntario_area")).toHaveLength(1);
  });
});
