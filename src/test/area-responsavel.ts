import { vi } from "vitest";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Tables } from "@/integrations/supabase/types";
import type { Linhas } from "@/dados/responsavel/converter";
import { hojeISO } from "@/util/datas";

type NomeTabela = keyof Database["public"]["Tables"];
export type Tabelas = { [N in NomeTabela]?: Tables<N>[] };
type Acao = "select" | "insert" | "update" | "delete";
type Linha = Record<string, unknown>;

export interface BancoFalso {
  tabelas: Tabelas;
  chamadas: { tabela: string; acao: Acao; valores?: unknown; filtros: [string, unknown][] }[];
  falharNa(tabela: NomeTabela, acao: Acao, mensagem: string, code?: string): void;
}

const criado = "2026-11-01T10:00:00+00:00";

const visita = (o: Partial<Tables<"visitas">> & { id: string; pessoa_id: string }): Tables<"visitas"> => ({
  grupo_id: "g1", cesta_itens: [], realizada: false, nao_realizada: false, data_visita: null, observacoes: "",
  pedido_oracao: "", motivo_nao_realizada: "", cesta_entregue: false, data_marcada: null, hora_marcada: null, created_at: criado, ...o,
});

const voluntario = (o: Partial<Tables<"voluntarios">> & { id: string; nome: string }): Tables<"voluntarios"> => ({
  telefone: "11999990001", disponibilidade: "Sábado", eh_lider: false, codigo: "ABCDEFGH23", casa_oracao: "Casa Norte",
  pode_controlar_alimentos: false, possui_carro: false, idade: 40, created_at: criado, ...o,
});

// Um responsável, três voluntários, um grupo, três famílias e uma visita de cada tipo.
export function tabelasResponsavel(parcial: Tabelas = {}): Tabelas {
  return {
    perfis: [{ id: "u1", nome: "Cibele Soares", telefone: "11988887777", perfil: "admin", ativo: true, criado_em: criado }],
    voluntarios: [
      voluntario({ id: "ana", nome: "Ana", eh_lider: true, idade: 30, disponibilidade: "Sábado" }),
      voluntario({ id: "bruno", nome: "Bruno", disponibilidade: "Sábado, Domingo" }),
      voluntario({ id: "carla", nome: "Carla", disponibilidade: "sábado de manhã", idade: null, pode_controlar_alimentos: true }),
    ],
    grupos: [{ id: "g1", nome: "Grupo 1", lider_id: "ana", created_at: criado }],
    grupo_voluntarios: [
      { id: "gv1", grupo_id: "g1", voluntario_id: "ana" },
      { id: "gv2", grupo_id: "g1", voluntario_id: "bruno" },
    ],
    pessoas: [
      { id: "maria", nome: "Dona Maria", telefone: "11988880001", endereco: "Rua A, 10", observacoes: "Acamada", created_at: criado },
      { id: "joao", nome: "Seu João", telefone: "11988880002", endereco: "Rua B, 20", observacoes: "", created_at: criado },
      { id: "lima", nome: "Família Lima", telefone: "11988880003", endereco: "Rua C, 30", observacoes: "", created_at: criado },
    ],
    alimentos: [
      { id: "arroz", nome: "Arroz", quantidade: 12, unidade: "kg", data_entrada: "2026-11-10", casa_oracao: "Casa Norte", inserido_por: "u1", inserido_por_voluntario: null, created_at: criado },
      { id: "feijao", nome: "Feijão", quantidade: 3, unidade: "pct", data_entrada: "2026-11-11", casa_oracao: "Casa Norte", inserido_por: null, inserido_por_voluntario: "carla", created_at: criado },
    ],
    visitas: [
      visita({ id: "vis-hoje", pessoa_id: "maria", data_marcada: hojeISO(), hora_marcada: "10:00:00" }),
      visita({ id: "vis-semdia", pessoa_id: "joao" }),
      visita({
        id: "vis-feita", pessoa_id: "lima", realizada: true, cesta_entregue: true, data_visita: "2026-11-20",
        observacoes: "Tudo bem", pedido_oracao: "Saúde", data_marcada: "2026-11-20", hora_marcada: "09:30:00",
      }),
      visita({ id: "vis-naofeita", pessoa_id: "maria", nao_realizada: true, motivo_nao_realizada: "Não estava em casa", data_marcada: "2026-11-21" }),
    ],
    visita_cesta_itens: [
      { visita_id: "vis-hoje", alimento_id: "arroz", quantidade: 2, created_at: criado },
      { visita_id: "vis-feita", alimento_id: "arroz", quantidade: 1, created_at: criado },
      { visita_id: "vis-naofeita", alimento_id: "arroz", quantidade: 1, created_at: criado },
    ],
    visita_presencas: [{ visita_id: "vis-feita", voluntario_id: "ana", created_at: criado }],
    pessoas_pendentes: [
      { id: "pp1", nome: "Dona Rosa", telefone: "11977770001", endereco: "Rua D, 1", observacoes: "Sem renda", status: "pendente", created_at: criado },
      { id: "pp2", nome: "Seu Paulo", telefone: "11977770002", endereco: "Rua E, 2", observacoes: "", status: "recusado", created_at: criado },
    ],
    voluntarios_pendentes: [
      { id: "vp1", nome: "Davi", telefone: "11966660001", disponibilidade: "Domingo", casa_oracao: "Casa Norte", possui_carro: true, idade: null, status: "pendente", created_at: criado },
      { id: "vp2", nome: "Eva", telefone: "11966660002", disponibilidade: "Sábado", casa_oracao: "Casa Sul", possui_carro: false, idade: 25, status: "recusado", created_at: criado },
    ],
    duvidas: [
      { id: "d1", nome: "Lia", telefone: "11955550001", mensagem: "Como ajudar?", status: "pendente", created_at: criado },
      { id: "d2", nome: "Rui", telefone: "11955550002", mensagem: "Onde fica?", status: "respondida", created_at: criado },
    ],
    configuracoes_financeiras: [{ id: true, saldo_mercado_pago: 1250.5, atualizado_em: "2026-12-01T10:00:00+00:00", atualizado_por: "u1" }],
    ...parcial,
  };
}

// As mesmas tabelas no formato que o provider entrega ao converterEstado.
export function linhasResponsavel(t: Tabelas = tabelasResponsavel()): Linhas {
  return {
    pessoas: t.pessoas ?? [], voluntarios: t.voluntarios ?? [], alimentos: t.alimentos ?? [], grupos: t.grupos ?? [],
    grupo_voluntarios: t.grupo_voluntarios ?? [], visitas: t.visitas ?? [], visita_cesta_itens: t.visita_cesta_itens ?? [],
    visita_presencas: t.visita_presencas ?? [], perfis: t.perfis ?? [], pessoas_pendentes: t.pessoas_pendentes ?? [],
    voluntarios_pendentes: t.voluntarios_pendentes ?? [], duvidas: t.duvidas ?? [],
    configuracoes_financeiras: t.configuracoes_financeiras?.[0] ?? null,
    responsavel: { nome: "Cibele Soares", telefone: "11988887777", email: "cibele@igreja.org" },
  };
}

// supabase.from(tabela) lendo e mudando `tabelas` em memória; auth com a sessão do admin u1.
export function instalarBancoFalso(tabelas: Tabelas): BancoFalso {
  const falhas: { tabela: string; acao: Acao; error: { message: string; code?: string } }[] = [];
  const banco: BancoFalso = {
    tabelas,
    chamadas: [],
    falharNa: (tabela, acao, message, code) => { falhas.push({ tabela, acao, error: { message, code } }); },
  };
  const mapa = tabelas as Record<string, Linha[]>;
  const linhasDe = (t: string) => (mapa[t] ??= []);

  vi.mocked(supabase.from).mockImplementation(((tabela: string) => {
    let acao: Acao = "select";
    let valores: unknown;
    let um: "single" | "maybeSingle" | null = null;
    const filtros: [string, unknown][] = [];
    const ordens: [string, boolean][] = [];

    const executar = () => {
      banco.chamadas.push({ tabela, acao, valores, filtros });
      const i = falhas.findIndex((f) => f.tabela === tabela && f.acao === acao);
      if (i >= 0) return { data: null, error: falhas.splice(i, 1)[0].error };
      const casa = (l: Linha) => filtros.every(([c, v]) => l[c] === v);
      let data: Linha[];
      if (acao === "insert") {
        data = [valores as Linha | Linha[]].flat().map((v) => ({ id: crypto.randomUUID(), created_at: new Date().toISOString(), ...v }));
        linhasDe(tabela).push(...data);
      } else if (acao === "update") {
        data = linhasDe(tabela).filter(casa);
        data.forEach((l) => Object.assign(l, valores));
      } else if (acao === "delete") {
        data = linhasDe(tabela).filter(casa);
        mapa[tabela] = linhasDe(tabela).filter((l) => !casa(l));
      } else {
        data = linhasDe(tabela).filter(casa);
      }
      data = data.map((l) => ({ ...l }));
      for (const [c, asc] of [...ordens].reverse()) {
        data.sort((a, b) => String(a[c]).localeCompare(String(b[c])) * (asc ? 1 : -1));
      }
      if (um === "maybeSingle") return { data: data[0] ?? null, error: null };
      if (um === "single") {
        return data.length === 1 ? { data: data[0], error: null } : { data: null, error: { message: "JSON object requested, multiple (or no) rows returned", code: "PGRST116" } };
      }
      return { data, error: null };
    };

    const q = {
      select: () => q,
      insert: (v: unknown) => { acao = "insert"; valores = v; return q; },
      update: (v: unknown) => { acao = "update"; valores = v; return q; },
      delete: () => { acao = "delete"; return q; },
      eq: (c: string, v: unknown) => { filtros.push([c, v]); return q; },
      order: (c: string, o?: { ascending?: boolean }) => { ordens.push([c, o?.ascending ?? true]); return q; },
      single: () => { um = "single"; return q; },
      maybeSingle: () => { um = "maybeSingle"; return q; },
      then: (ok?: (r: unknown) => unknown, nok?: (e: unknown) => unknown) => Promise.resolve(executar()).then(ok, nok),
    };
    return q;
  }) as never);

  vi.mocked(supabase.auth.getSession).mockResolvedValue({
    data: { session: { access_token: "t", user: { id: "u1", email: "cibele@igreja.org" } } },
    error: null,
  } as never);

  return banco;
}

// Simula o Supabase avisando o app (TOKEN_REFRESHED, USER_UPDATED, SIGNED_OUT) e deixa o React pintar o que mudou.
// `perfilLento`: a leitura do perfil demora, para um remount indevido (loading=true) aparecer antes de terminar.
export async function emitirAuth(evento: string, sessao: unknown, perfilLento = false) {
  const { act } = await import("@testing-library/react");
  const ouvinte = vi.mocked(supabase.auth.onAuthStateChange).mock.calls.at(-1)![0] as (e: string, s: unknown) => void;
  if (perfilLento) {
    const from = vi.mocked(supabase.from);
    const original = from.getMockImplementation()!;
    from.mockImplementation(((tabela: string) => {
      const q = original(tabela as never) as { maybeSingle: () => PromiseLike<unknown> };
      if (tabela === "perfis") {
        const real = q.maybeSingle.bind(q);
        q.maybeSingle = () => ({ then: (ok: never, nok: never) => new Promise((r) => setTimeout(r, 80)).then(() => real()).then(ok, nok) });
      }
      return q;
    }) as never);
  }
  await act(async () => { ouvinte(evento, sessao); await new Promise((r) => setTimeout(r, 30)); });
}
