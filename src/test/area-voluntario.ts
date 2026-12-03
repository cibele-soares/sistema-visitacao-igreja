import { hojeISO } from "@/util/datas";

const visita = (o: Record<string, unknown>) => ({
  grupoId: "g1", pessoaId: "p1", realizada: false, naoRealizada: false, dataVisita: null,
  observacoes: null, pedidoOracao: null, motivoNaoRealizada: null, cestaEntregue: false,
  cestaItens: [], dataMarcada: null, horaMarcada: null, presentes: [], ...o,
});

// Formato da voluntario_area depois da M3.
export function areaJson(parcial: Record<string, unknown> = {}) {
  return {
    voluntario: {
      id: "v1", nome: "Ana Lima", telefone: "11999990001", disponibilidade: "Sábados", ehLider: true,
      casaOracao: "Casa Norte", codigo: "ANA123", podeControlarAlimentos: true,
    },
    grupos: [{ id: "g1", nome: "Grupo Norte", liderId: "v1", voluntarioIds: ["v1", "v2"] }],
    voluntarios: [
      { id: "v1", nome: "Ana Lima", telefone: "11999990001" },
      { id: "v2", nome: "Bruno Reis", telefone: "11999990002" },
    ],
    pessoas: [
      { id: "p1", nome: "Dona Maria", telefone: "11988880001", endereco: "Rua A, 10", observacoes: "Acamada" },
      { id: "p2", nome: "Seu José", telefone: "11988880002", endereco: "Rua B, 20", observacoes: "" },
    ],
    visitas: [
      visita({ id: "vis1", dataMarcada: hojeISO(), horaMarcada: "14:00", cestaItens: [{ alimentoId: "a1", nome: "Arroz", quantidade: 2, unidade: "kg" }], presentes: ["v1"] }),
      visita({ id: "vis2", pessoaId: "p2" }),
      visita({ id: "vis3", realizada: true, dataVisita: "2026-11-20", observacoes: "Tudo bem", pedidoOracao: "Saúde", cestaEntregue: true, dataMarcada: "2026-11-20", horaMarcada: "10:00" }),
      visita({ id: "vis4", pessoaId: "p2", naoRealizada: true, motivoNaoRealizada: "Não estava em casa", dataMarcada: "2026-11-21" }),
    ],
    ...parcial,
  };
}
