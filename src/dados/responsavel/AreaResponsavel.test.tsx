import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthProvider } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { instalarBancoFalso, tabelasResponsavel, type BancoFalso } from "@/test/area-responsavel";
import { AreaResponsavelProvider, useAreaResponsavel, useAreaResponsavelSeHouver } from "./AreaResponsavel";

const rpc = vi.mocked(supabase.rpc) as unknown as ReturnType<typeof vi.fn>;
let ctx: ReturnType<typeof useAreaResponsavel>;
let banco: BancoFalso;

function Espiao() {
  ctx = useAreaResponsavel();
  return <p>famílias: {ctx.estado.pessoas.map((p) => p.nome).join(", ")}</p>;
}
function montar() {
  return render(<AuthProvider><AreaResponsavelProvider><Espiao /></AreaResponsavelProvider></AuthProvider>);
}
const maria = () => tabelasResponsavel().pessoas![0];

// Segura cada consulta de `pessoas` até soltar; a resposta é tirada na hora da consulta.
function segurarPessoas(): (() => void)[] {
  const portoes: (() => void)[] = [];
  const original = vi.mocked(supabase.from).getMockImplementation()!;
  vi.mocked(supabase.from).mockImplementation(((t: string) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const q = original(t as never) as any;
    if (t !== "pessoas") return q;
    let soltar = () => {};
    const portao = new Promise<void>((r) => { soltar = r; });
    portoes.push(soltar);
    const w = {
      select: () => w, order: () => w,
      then: (ok: (r: unknown) => unknown, nok: (e: unknown) => unknown) => {
        const resposta = new Promise((r) => q.then(r));
        return portao.then(() => resposta).then(ok, nok);
      },
    };
    return w;
  }) as never);
  return portoes;
}

beforeEach(() => {
  rpc.mockReset();
  banco = instalarBancoFalso(tabelasResponsavel());
});
afterEach(() => { vi.useRealTimers(); });

describe("AreaResponsavelProvider", () => {
  it("mostra o esqueleto e depois os dados, com o e-mail da sessão", async () => {
    montar();
    expect(screen.getByText(/Carregando o painel/)).toBeInTheDocument();
    expect(await screen.findByText("famílias: Dona Maria, Família Lima, Seu João")).toBeInTheDocument();
    await waitFor(() => expect(ctx.estado.responsavel).toEqual({ nome: "Cibele Soares", telefone: "11988887777", email: "cibele@igreja.org" }));
  });

  it("fora do provider o hook opcional devolve null", () => {
    let valor: unknown = "x";
    function Fora() { valor = useAreaResponsavelSeHouver(); return null; }
    render(<Fora />);
    expect(valor).toBeNull();
  });

  it("mudança ao vivo recarrega depois de 250 ms, sem esqueleto", async () => {
    montar();
    await screen.findByText(/Dona Maria/);
    const canal = vi.mocked(supabase.channel).mock.results.at(-1)!.value;
    expect(supabase.channel).toHaveBeenLastCalledWith("responsavel-sync");
    const tabelas = canal.on.mock.calls.map((c: unknown[]) => (c[1] as { table: string }).table);
    expect(tabelas).toEqual(["pessoas", "voluntarios", "alimentos", "grupos", "grupo_voluntarios", "visitas", "visita_cesta_itens", "visita_presencas"]);
    const avisar = canal.on.mock.calls[0][2] as () => void;

    banco.tabelas.pessoas!.push({ ...maria(), id: "nova", nome: "Ana Nova" });
    vi.useFakeTimers();
    const consultas = () => banco.chamadas.filter((c) => c.tabela === "pessoas").length;
    const antes = consultas();
    act(() => { avisar(); vi.advanceTimersByTime(249); });
    expect(consultas()).toBe(antes);
    await act(async () => { vi.advanceTimersByTime(1); });
    vi.useRealTimers();
    expect(await screen.findByText(/Ana Nova/)).toBeInTheDocument();
    expect(consultas()).toBe(antes + 1);
    expect(screen.queryByText(/Carregando o painel/)).toBeNull();
  });

  it("resposta velha que chega depois não sobrescreve a nova", async () => {
    montar();
    await screen.findByText(/Dona Maria/);
    const portoes = segurarPessoas();
    let primeira: Promise<void> = Promise.resolve();
    banco.tabelas.pessoas = [{ ...maria(), nome: "Primeira" }];
    await act(async () => { primeira = ctx.recarregar(); });
    banco.tabelas.pessoas = [{ ...maria(), nome: "Segunda" }];
    let segunda: Promise<void> = Promise.resolve();
    await act(async () => { segunda = ctx.recarregar(); });
    portoes[1]();
    await act(async () => { await segunda; });
    expect(screen.getByText("famílias: Segunda")).toBeInTheDocument();
    portoes[0]();
    await act(async () => { await primeira; });
    expect(screen.getByText("famílias: Segunda")).toBeInTheDocument();
  });

  it("falha na primeira carga mostra o alerta e Tentar de novo recarrega", async () => {
    banco.falharNa("pessoas", "select", "Failed to fetch");
    montar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar. Confira a internet.");
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByText(/Dona Maria/)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("aprovarVoluntario manda um código de 10 caracteres e devolve esse código", async () => {
    rpc.mockResolvedValue({ data: { id: "v9" }, error: null });
    montar();
    await screen.findByText(/Dona Maria/);
    let codigo = "";
    await act(async () => { codigo = await ctx.acoes.aprovarVoluntario("vp1"); });
    expect(codigo).toMatch(/^[A-Z2-9]{10}$/);
    expect(rpc).toHaveBeenCalledWith("aprovar_voluntario_pendente", { p_id: "vp1", p_codigo: codigo });
  });

  it("editarRegistro de visita que não está registrada rejeita", async () => {
    montar();
    await screen.findByText(/Dona Maria/);
    await expect(ctx.acoes.editarRegistro("vis-hoje", { data: "2026-12-01", relato: "x", pedidoOracao: "" }))
      .rejects.toThrow("Essa visita não está mais registrada.");
  });

  it("excluirPedido só apaga pedido em Ver depois", async () => {
    montar();
    await screen.findByText(/Dona Maria/);
    await expect(ctx.acoes.excluirPedido("pessoa", "pp1")).rejects.toThrow("Solicitação não encontrada");
    expect(banco.tabelas.pessoas_pendentes!.map((p) => p.id)).toContain("pp1");
    await act(async () => { await ctx.acoes.excluirPedido("pessoa", "pp2"); });
    expect(banco.tabelas.pessoas_pendentes!.map((p) => p.id)).not.toContain("pp2");
  });

  it("removerVisita não apaga visita que já foi registrada", async () => {
    montar();
    await screen.findByText(/Dona Maria/);
    await expect(ctx.acoes.removerVisita("vis-feita")).rejects.toThrow("Essa visita não está mais registrada.");
    await expect(ctx.acoes.removerVisita("vis-naofeita")).rejects.toThrow("Essa visita não está mais registrada.");
    expect(banco.tabelas.visitas!.map((v) => v.id)).toContain("vis-feita");
    await act(async () => { await ctx.acoes.removerVisita("vis-hoje"); });
    expect(banco.tabelas.visitas!.map((v) => v.id)).not.toContain("vis-hoje");
  });

  it("alternarPresenca que já estava marcada no banco conta como feito", async () => {
    montar();
    await screen.findByText(/Dona Maria/);
    banco.falharNa("visita_presencas", "insert", "duplicate key", "23505");
    await act(async () => { await expect(ctx.acoes.alternarPresenca("vis-hoje", "bruno")).resolves.toBeUndefined(); });
  });

  it("erro do banco chega com a mensagem e o código", async () => {
    montar();
    await screen.findByText(/Dona Maria/);
    banco.falharNa("alimentos", "delete", "violates foreign key", "23503");
    await expect(ctx.acoes.removerAlimento("arroz")).rejects.toMatchObject({ message: "violates foreign key", code: "23503" });
  });
});
