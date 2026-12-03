import type { Tables } from "@/integrations/supabase/types";
import type { Estado, StatusPedido, Visita } from "@/dados/tipos";

export interface Linhas {
  pessoas: Tables<"pessoas">[];
  voluntarios: Tables<"voluntarios">[];
  alimentos: Tables<"alimentos">[];
  grupos: Tables<"grupos">[];
  grupo_voluntarios: Tables<"grupo_voluntarios">[];
  visitas: Tables<"visitas">[];
  visita_cesta_itens: Tables<"visita_cesta_itens">[];
  visita_presencas: Tables<"visita_presencas">[];
  perfis: Pick<Tables<"perfis">, "id" | "nome">[];
  pessoas_pendentes: Tables<"pessoas_pendentes">[];
  voluntarios_pendentes: Tables<"voluntarios_pendentes">[];
  duvidas: Tables<"duvidas">[];
  configuracoes_financeiras: Tables<"configuracoes_financeiras"> | null;
  responsavel: { nome: string; telefone: string; email: string };
}

const statusPedido = (s: string): StatusPedido => (s === "recusado" ? "analise" : "pendente");

export function converterEstado(l: Linhas): Estado {
  const nomePerfil = new Map(l.perfis.map((p) => [p.id, p.nome]));
  const nomeVoluntario = new Map(l.voluntarios.map((v) => [v.id, v.nome]));
  const alimentos = new Map(l.alimentos.map((a) => [a.id, a]));

  return {
    pessoas: l.pessoas.map((p) => ({ id: p.id, nome: p.nome, telefone: p.telefone, endereco: p.endereco, bairro: "", situacao: p.observacoes })),
    voluntarios: l.voluntarios.map((v) => ({
      id: v.id, nome: v.nome, telefone: v.telefone, idade: v.idade, casaOracao: v.casa_oracao, disponibilidade: v.disponibilidade,
      possuiCarro: v.possui_carro, codigo: v.codigo, controlaAlimentos: v.pode_controlar_alimentos,
    })),
    grupos: l.grupos.map((g) => ({
      id: g.id, nome: g.nome, liderId: g.lider_id ?? "",
      voluntarioIds: l.grupo_voluntarios.filter((gv) => gv.grupo_id === g.id).map((gv) => gv.voluntario_id),
    })),
    visitas: l.visitas.map((x): Visita => {
      const status = x.realizada ? "feita" : x.nao_realizada ? "nao_feita" : "falta";
      return {
        id: x.id, pessoaId: x.pessoa_id, grupoId: x.grupo_id, status,
        data: x.data_marcada ?? "",
        hora: (x.hora_marcada ?? "").slice(0, 5), // o PostgREST devolve HH:MM:SS
        cesta: l.visita_cesta_itens.filter((i) => i.visita_id === x.id).map((i) => ({
          alimentoId: i.alimento_id, quantidade: i.quantidade,
          nome: alimentos.get(i.alimento_id)?.nome ?? "Alimento removido", unidade: alimentos.get(i.alimento_id)?.unidade ?? "",
        })),
        ...(status === "feita" && {
          registro: { data: x.data_visita ?? "", cestaEntregue: x.cesta_entregue, relato: x.observacoes, pedidoOracao: x.pedido_oracao ?? "" },
        }),
        ...(status === "nao_feita" && { motivoNaoRealizada: x.motivo_nao_realizada }),
        presentes: l.visita_presencas.filter((p) => p.visita_id === x.id).map((p) => p.voluntario_id),
      };
    }),
    alimentos: l.alimentos.map((a) => ({
      id: a.id, nome: a.nome, quantidade: a.quantidade, unidade: a.unidade, casaOracao: a.casa_oracao, entrada: a.data_entrada,
      cadastradoPor: (a.inserido_por && nomePerfil.get(a.inserido_por)) || (a.inserido_por_voluntario && nomeVoluntario.get(a.inserido_por_voluntario)) || "",
    })),
    pessoasPendentes: l.pessoas_pendentes.map((p) => ({
      id: p.id, nome: p.nome, telefone: p.telefone, endereco: p.endereco, necessidade: p.observacoes, status: statusPedido(p.status),
    })),
    voluntariosPendentes: l.voluntarios_pendentes.map((v) => ({
      id: v.id, nome: v.nome, telefone: v.telefone, idade: v.idade, casaOracao: v.casa_oracao, disponibilidade: v.disponibilidade,
      possuiCarro: v.possui_carro, status: statusPedido(v.status),
    })),
    duvidas: l.duvidas.map((d) => ({ id: d.id, nome: d.nome, telefone: d.telefone, mensagem: d.mensagem, respondida: d.status === "respondida" })),
    saldo: Number(l.configuracoes_financeiras?.saldo_mercado_pago ?? 0),
    saldoAtualizadoEm: l.configuracoes_financeiras?.atualizado_em.slice(0, 10) ?? "",
    responsavel: l.responsavel,
  };
}
