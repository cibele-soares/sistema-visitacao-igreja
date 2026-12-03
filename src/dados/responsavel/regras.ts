import type { Estado, Grupo, Pessoa, Visita } from "@/dados/tipos";
import { DIAS } from "@/telas/publico/QueroSerVoluntario";
import { hojeISO } from "@/util/datas";

// Abaixo disso o alimento aparece como "acabando".
export const ESTOQUE_BAIXO = 10;

// Estoque menos o que já está reservado nas cestas de outras visitas marcadas (regra da M4).
export function estoqueDisponivel(e: Estado, alimentoId: string, visitaId: string): number {
  const estoque = e.alimentos.find((a) => a.id === alimentoId)?.quantidade ?? 0;
  const reservado = e.visitas
    .filter((v) => v.status === "falta" && v.id !== visitaId)
    .flatMap((v) => v.cesta)
    .filter((i) => i.alimentoId === alimentoId)
    .reduce((soma, i) => soma + i.quantidade, 0);
  return Math.max(0, estoque - reservado);
}

// Visitas cujo dia já chegou (ou sem dia marcado) e que ainda não têm registro.
export function esperandoRegistro(e: Estado, hoje: string = hojeISO()): Visita[] {
  return e.visitas.filter((v) => v.status === "falta" && (v.data === "" || v.data <= hoje));
}

// O mesmo número do selo do menu: "Ver depois" (em análise) não conta.
export function pedidosPendentes(e: Estado): number {
  return [...e.pessoasPendentes, ...e.voluntariosPendentes].filter((p) => p.status === "pendente").length;
}

export interface Pendencia {
  texto: string;
  para: string;
}

// "Para fazer hoje" do Início do responsável: só o que pede ação, cada um com o lugar onde se resolve.
export function pendenciasDoDia(e: Estado, hoje: string = hojeISO()): Pendencia[] {
  const itens: [number, string, string, string][] = [
    [pedidosPendentes(e), "/app/pedidos", "pedido pendente", "pedidos pendentes"],
    [esperandoRegistro(e, hoje).length, "/app/registros", "visita esperando registro", "visitas esperando registro"],
    [e.duvidas.filter((d) => !d.respondida).length, "/app/duvidas", "dúvida sem resposta", "dúvidas sem resposta"],
    [e.alimentos.filter((a) => a.quantidade < ESTOQUE_BAIXO).length, "/app/alimentos", "alimento acabando", "alimentos acabando"],
  ];
  return itens.filter(([n]) => n > 0).map(([n, para, um, varios]) => ({ texto: `${n} ${n === 1 ? um : varios}`, para }));
}

// "Sábado, Domingo" vira os dias; texto livre antigo ("sábado de manhã") vira null.
export function diasDe(texto: string): string[] | null {
  const partes = texto.split(", ");
  return partes.every((p) => DIAS.includes(p)) ? partes : null;
}

// ponytail: o grupo não guarda disponibilidade; usa a do primeiro integrante. Vira campo próprio se precisar editar.
export function disponibilidadeDoGrupo(e: Estado, grupo: Grupo): string {
  if (grupo.voluntarioIds.length === 0) return "Sem voluntários";
  const disponibilidade = e.voluntarios.find((v) => v.id === grupo.voluntarioIds[0])?.disponibilidade ?? "";
  return diasDe(disponibilidade) ? disponibilidade : "Outros horários";
}

export function agruparPor<T>(itens: T[], chave: (item: T) => string): [string, T[]][] {
  const mapa = new Map<string, T[]>();
  for (const item of itens) mapa.set(chave(item), [...(mapa.get(chave(item)) ?? []), item]);
  return [...mapa.entries()];
}

export function alimentoEmCesta(e: Estado, alimentoId: string): boolean {
  return e.visitas.some((v) => v.cesta.some((i) => i.alimentoId === alimentoId));
}

// Qualquer visita, de qualquer status, prende o grupo (o histórico perderia o grupo).
export function grupoTemVisitas(e: Estado, grupoId: string): boolean {
  return e.visitas.some((v) => v.grupoId === grupoId);
}

export function pessoaDaVisita(dados: { pessoas: Pessoa[] }, visita: Visita): Pessoa {
  return dados.pessoas.find((p) => p.id === visita.pessoaId) ?? { id: "", nome: "Pessoa não encontrada", telefone: "", endereco: "", bairro: "", situacao: "" };
}
