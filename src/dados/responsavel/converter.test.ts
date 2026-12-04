import { describe, expect, it } from "vitest";
import { linhasResponsavel as linhasDoTeste } from "@/test/area-responsavel";
import { hojeISO } from "@/util/datas";
import { converterEstado } from "./converter";

describe("converterEstado", () => {
  const e = converterEstado(linhasDoTeste());
  const visita = (id: string) => e.visitas.find((v) => v.id === id)!;

  it("converte os três status da visita", () => {
    expect(visita("vis-hoje").status).toBe("falta");
    expect(visita("vis-feita").status).toBe("feita");
    expect(visita("vis-naofeita").status).toBe("nao_feita");
    expect(visita("vis-feita").registro).toEqual({ data: "2026-11-20", cestaEntregue: true, relato: "Tudo bem", pedidoOracao: "Saúde" });
    expect(visita("vis-naofeita").motivoNaoRealizada).toBe("Não estava em casa");
    expect(visita("vis-hoje").registro).toBeUndefined();
    expect(visita("vis-hoje").motivoNaoRealizada).toBeUndefined();
  });

  it("visita sem dia fica com data vazia e a hora perde os segundos", () => {
    expect(visita("vis-semdia").data).toBe("");
    expect(visita("vis-semdia").hora).toBe("");
    expect(visita("vis-hoje").data).toBe(hojeISO());
    expect(visita("vis-hoje").hora).toBe("10:00");
  });

  it("cesta traz nome e unidade; presentes vêm de visita_presencas", () => {
    expect(visita("vis-hoje").cesta).toEqual([{ alimentoId: "arroz", quantidade: 2, nome: "Arroz", unidade: "kg" }]);
    expect(visita("vis-feita").presentes).toEqual(["ana"]);
    expect(visita("vis-hoje").presentes).toEqual([]);
  });

  it("alimento removido aparece com nome fixo", () => {
    const l = linhasDoTeste();
    l.visita_cesta_itens = [{ visita_id: "vis-hoje", alimento_id: "sumiu", quantidade: 1, created_at: "" }];
    expect(converterEstado(l).visitas.find((v) => v.id === "vis-hoje")!.cesta[0]).toMatchObject({ nome: "Alimento removido", unidade: "" });
  });

  it("pedidos, dúvidas e saldo", () => {
    expect(e.pessoasPendentes.map((p) => p.status)).toEqual(["pendente", "analise"]);
    expect(e.pessoasPendentes[0].necessidade).toBe("Sem renda");
    expect(e.voluntariosPendentes.map((p) => p.status)).toEqual(["pendente", "analise"]);
    expect(e.voluntariosPendentes[0].idade).toBeNull();
    expect(e.duvidas.map((d) => d.respondida)).toEqual([false, true]);
    expect(e.saldo).toBe(1250.5);
    expect(e.saldoAtualizadoEm).toBe("2026-12-01");
    expect(e.responsavel.email).toBe("cibele@igreja.org");
  });

  it("voluntários, grupos, famílias e alimentos", () => {
    const carla = e.voluntarios.find((v) => v.id === "carla")!;
    expect(carla.idade).toBeNull();
    expect(carla.controlaAlimentos).toBe(true);
    expect(e.grupos).toEqual([{ id: "g1", nome: "Grupo 1", liderId: "ana", voluntarioIds: ["ana", "bruno"] }]);
    expect(e.pessoas[0]).toEqual({ id: "maria", nome: "Dona Maria", telefone: "11988880001", endereco: "Rua A, 10", bairro: "", situacao: "Acamada" });
    expect(e.alimentos.map((a) => a.cadastradoPor)).toEqual(["Cibele Soares", "Carla"]);
    expect(e.alimentos[1]).toMatchObject({ unidade: "pct", entrada: "2026-11-11" });
  });

  it("sem configuração financeira o saldo é zero", () => {
    const l = linhasDoTeste();
    l.configuracoes_financeiras = null;
    expect(converterEstado(l)).toMatchObject({ saldo: 0, saldoAtualizadoEm: "" });
  });
});
