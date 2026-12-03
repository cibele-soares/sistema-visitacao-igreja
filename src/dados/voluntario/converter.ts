import type { Grupo, Pessoa, Visita } from "@/dados/tipos";

export interface VoluntarioDaArea { id: string; nome: string; telefone: string; casaOracao: string; codigo: string; controlaAlimentos: boolean }
export interface Colega { id: string; nome: string; telefone: string }
export interface AreaVoluntario {
  voluntario: VoluntarioDaArea;
  grupos: Grupo[];
  colegas: Colega[]; // inclui o próprio voluntário
  pessoas: Pessoa[];
  visitas: Visita[];
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function converterArea(json: unknown): AreaVoluntario {
  const j = json as any;
  if (!j || !j.voluntario || !Array.isArray(j.grupos) || !Array.isArray(j.voluntarios) || !Array.isArray(j.pessoas) || !Array.isArray(j.visitas)) {
    throw new Error("Resposta inválida do servidor.");
  }
  const v = j.voluntario;
  return {
    voluntario: {
      id: v.id, nome: v.nome, telefone: v.telefone ?? "", casaOracao: v.casaOracao ?? "",
      codigo: v.codigo ?? "", controlaAlimentos: !!v.podeControlarAlimentos,
    },
    grupos: j.grupos.map((g: any) => ({ id: g.id, nome: g.nome, liderId: g.liderId, voluntarioIds: g.voluntarioIds ?? [] })),
    colegas: j.voluntarios.map((c: any) => ({ id: c.id, nome: c.nome, telefone: c.telefone ?? "" })),
    pessoas: j.pessoas.map((p: any) => ({
      id: p.id, nome: p.nome, telefone: p.telefone ?? "", endereco: p.endereco ?? "", bairro: "", situacao: p.observacoes ?? "",
    })),
    visitas: j.visitas.map((x: any): Visita => {
      const feita = !!x.realizada;
      const naoFeita = !feita && !!x.naoRealizada;
      return {
        id: x.id, pessoaId: x.pessoaId, grupoId: x.grupoId,
        status: feita ? "feita" : naoFeita ? "nao_feita" : "falta",
        data: x.dataMarcada ?? "", hora: x.horaMarcada ?? "",
        cesta: (x.cestaItens ?? []).map((i: any) => ({ alimentoId: i.alimentoId, quantidade: i.quantidade, nome: i.nome, unidade: i.unidade })),
        ...(feita && { registro: { data: x.dataVisita ?? "", cestaEntregue: !!x.cestaEntregue, relato: x.observacoes ?? "", pedidoOracao: x.pedidoOracao ?? "" } }),
        ...(naoFeita && { motivoNaoRealizada: x.motivoNaoRealizada ?? "" }),
        presentes: x.presentes ?? [],
      };
    }),
  };
}
