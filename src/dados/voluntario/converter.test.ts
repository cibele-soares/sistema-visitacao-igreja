import { beforeEach, describe, expect, it } from "vitest";
import { areaJson } from "@/test/area-voluntario";
import { VOLUNTEER_EXPIRES_KEY, VOLUNTEER_TOKEN_KEY } from "@/lib/volunteer-session";
import { converterArea } from "./converter";
import { lerTokenVoluntario, salvarSessaoVoluntario } from "./sessao";

describe("converterArea", () => {
  const area = converterArea(areaJson());
  it("traduz os quatro status", () => {
    expect(area.visitas.map((v) => v.status)).toEqual(["falta", "falta", "feita", "nao_feita"]);
    expect(area.visitas[2].registro).toEqual({ data: "2026-11-20", cestaEntregue: true, relato: "Tudo bem", pedidoOracao: "Saúde" });
    expect(area.visitas[3].motivoNaoRealizada).toBe("Não estava em casa");
    expect(area.visitas[0].registro).toBeUndefined();
  });
  it("visita sem dia fica com data vazia", () => {
    expect(area.visitas[1]).toMatchObject({ data: "", hora: "" });
  });
  it("cesta traz nome e unidade", () => {
    expect(area.visitas[0].cesta).toEqual([{ alimentoId: "a1", quantidade: 2, nome: "Arroz", unidade: "kg" }]);
  });
  it("mapeia voluntário, colegas e pessoas", () => {
    expect(area.voluntario.controlaAlimentos).toBe(true);
    expect(area.colegas).toHaveLength(2);
    expect(area.pessoas[0]).toMatchObject({ bairro: "", situacao: "Acamada" });
  });
  it("sem visitas lança erro", () => {
    const { visitas: _v, ...resto } = areaJson();
    expect(() => converterArea(resto)).toThrow("Resposta inválida do servidor.");
  });
});

describe("sessão", () => {
  beforeEach(() => sessionStorage.clear());
  it("token vencido devolve null e limpa as chaves", () => {
    salvarSessaoVoluntario("t", new Date(Date.now() - 1000).toISOString());
    expect(lerTokenVoluntario()).toBeNull();
    expect(sessionStorage.getItem(VOLUNTEER_TOKEN_KEY)).toBeNull();
    expect(sessionStorage.getItem(VOLUNTEER_EXPIRES_KEY)).toBeNull();
  });
  it("token válido é devolvido", () => {
    salvarSessaoVoluntario("t", new Date(Date.now() + 60000).toISOString());
    expect(lerTokenVoluntario()).toBe("t");
  });
});

describe("converterAlimentos", () => {
  it("aceita o formato válido", async () => {
    const { converterAlimentos } = await import("./AreaVoluntario");
    expect(converterAlimentos({ podeControlarAlimentos: true, meusAlimentos: [{ id: "a", nome: "Arroz", quantidade: 1, unidade: "kg", casaOracao: "X", dataEntrada: "2026-01-01" }] }))
      .toEqual([{ id: "a", nome: "Arroz", quantidade: 1, unidade: "kg", casaOracao: "X", entrada: "2026-01-01" }]);
  });
  it("formato inválido lança erro", async () => {
    const { converterAlimentos } = await import("./AreaVoluntario");
    expect(() => converterAlimentos({ podeControlarAlimentos: true })).toThrow("Resposta inválida do servidor.");
    expect(() => converterAlimentos({ meusAlimentos: [] })).toThrow("Resposta inválida do servidor.");
  });
});
