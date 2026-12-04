import { describe, expect, it } from "vitest";
import { linhasResponsavel } from "@/test/area-responsavel";
import { dataRelativaISO, hojeISO } from "@/util/datas";
import { converterEstado } from "./converter";
import { ERRO_REDE, textoDoErro } from "./erros";
import {
  diasDe, disponibilidadeDoGrupo, esperandoRegistro, estoqueDisponivel, grupoTemVisitas, pedidosPendentes, pendenciasDoDia,
} from "./regras";

const e = converterEstado(linhasResponsavel());
const hoje = hojeISO();

describe("regras do responsável", () => {
  it("estoqueDisponivel desconta só as visitas marcadas, sem contar a própria", () => {
    expect(estoqueDisponivel(e, "arroz", "outra")).toBe(10);
    expect(estoqueDisponivel(e, "arroz", "vis-hoje")).toBe(12);
    expect(estoqueDisponivel(e, "feijao", "outra")).toBe(3);
  });

  it("esperandoRegistro inclui hoje e sem dia e exclui amanhã", () => {
    const amanha = { ...e, visitas: e.visitas.map((v) => (v.id === "vis-hoje" ? { ...v, data: dataRelativaISO(1) } : v)) };
    expect(esperandoRegistro(e, hoje).map((v) => v.id).sort()).toEqual(["vis-hoje", "vis-semdia"]);
    expect(esperandoRegistro(amanha, hoje).map((v) => v.id)).toEqual(["vis-semdia"]);
  });

  it("pendenciasDoDia conta só pedidos pendentes e dúvidas sem resposta", () => {
    expect(pedidosPendentes(e)).toBe(2);
    expect(pendenciasDoDia(e, hoje).map((p) => p.texto)).toEqual([
      "2 pedidos pendentes", "2 visitas esperando registro", "1 dúvida sem resposta", "1 alimento acabando",
    ]);
  });

  it("diasDe separa dias conhecidos e devolve null para texto livre", () => {
    expect(diasDe("Sábado, Domingo")).toEqual(["Sábado", "Domingo"]);
    expect(diasDe("sábado de manhã")).toBeNull();
  });

  it("disponibilidadeDoGrupo usa o primeiro membro", () => {
    const g = e.grupos[0];
    expect(disponibilidadeDoGrupo(e, g)).toBe("Sábado");
    expect(disponibilidadeDoGrupo(e, { ...g, voluntarioIds: ["carla"] })).toBe("Outros horários");
    expect(disponibilidadeDoGrupo(e, { ...g, voluntarioIds: [] })).toBe("Sem voluntários");
  });

  it("grupoTemVisitas olha visitas de qualquer status", () => {
    expect(grupoTemVisitas(e, "g1")).toBe(true);
    expect(grupoTemVisitas(e, "g2")).toBe(false);
  });
});

describe("textoDoErro", () => {
  it("traduz as mensagens do banco", () => {
    expect(textoDoErro(new Error("Estoque insuficiente para concluir a visita"))).toBe(
      "Falta alimento no estoque para esta cesta. Tire itens da cesta ou marque que a cesta não foi entregue.",
    );
    expect(textoDoErro(new Error("Solicitação não encontrada"))).toBe("Esse pedido já foi resolvido por outra pessoa. A lista foi atualizada.");
    expect(textoDoErro(new Error("Visita não encontrada"))).toBe("Essa visita mudou enquanto você mexia. A lista foi atualizada.");
    expect(textoDoErro(new Error("Essa visita não está mais registrada."))).toBe("Essa visita mudou enquanto você mexia. A lista foi atualizada.");
    expect(textoDoErro(Object.assign(new Error("update or delete violates foreign key"), { code: "23503" }))).toBe(
      "Esse item está ligado a outros dados e não pode ser removido.",
    );
    expect(textoDoErro(new Error("Nome do grupo inválido"))).toBe("O nome do grupo precisa ter pelo menos 2 letras.");
    expect(textoDoErro(new Error("Visita já foi concluída"))).toBe("Essa visita mudou enquanto você mexia. A lista foi atualizada.");
    expect(textoDoErro(new Error("Estoque insuficiente. Disponível para reserva: 3"))).toBe(
      "Falta alimento no estoque para esta cesta. Tire itens da cesta ou marque que a cesta não foi entregue.",
    );
    expect(textoDoErro(new Error("Failed to fetch"))).toBe(ERRO_REDE);
    expect(textoDoErro("qualquer coisa")).toBe(ERRO_REDE);
  });
});
