import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BotaoPrincipal } from "@/componentes/BotaoPrincipal";
import { Esqueleto } from "@/componentes/Esqueleto";
import { useAuth } from "@/context/AuthContext";
import type { Estado, RegistroVisita } from "@/dados/tipos";
import { supabase } from "@/integrations/supabase/client";
import type { Database, TablesUpdate } from "@/integrations/supabase/types";
import { generateAccessCode } from "@/lib/access-code";
import { hojeISO } from "@/util/datas";
import { converterEstado, type Linhas } from "./converter";

export type TipoPedido = "pessoa" | "voluntario";
export interface NovaPessoa { nome: string; telefone: string; endereco: string; situacao: string }
export interface DadosVoluntario {
  nome: string; telefone: string; idade: number; casaOracao: string; disponibilidade: string; possuiCarro: boolean; controlaAlimentos: boolean;
}

export interface AcoesResponsavel {
  aprovarPessoa(id: string): Promise<string>;
  aprovarVoluntario(id: string): Promise<string>;
  deixarEmAnalise(tipo: TipoPedido, id: string): Promise<void>;
  devolverParaPendentes(tipo: TipoPedido, id: string): Promise<void>;
  excluirPedido(tipo: TipoPedido, id: string): Promise<void>;
  marcarVisita(d: { pessoaId: string; grupoId: string; data: string; hora: string }): Promise<string>;
  removerVisita(id: string): Promise<void>;
  definirItemCesta(visitaId: string, alimentoId: string, quantidade: number): Promise<void>;
  registrarVisita(id: string, r: RegistroVisita): Promise<void>;
  marcarNaoRealizada(id: string, motivo: string): Promise<void>;
  editarRegistro(id: string, r: Omit<RegistroVisita, "cestaEntregue">): Promise<void>;
  desfazerRegistro(id: string): Promise<void>;
  cadastrarPessoa(d: NovaPessoa): Promise<void>;
  editarPessoa(id: string, d: NovaPessoa): Promise<void>;
  removerPessoa(id: string): Promise<void>;
  cadastrarVoluntario(d: DadosVoluntario): Promise<string>;
  editarVoluntario(id: string, d: DadosVoluntario): Promise<void>;
  moverVoluntarioParaAnalise(id: string): Promise<void>;
  alternarPresenca(visitaId: string, voluntarioId: string): Promise<void>;
  criarGrupo(nome: string, voluntarioIds: string[], liderId: string): Promise<void>;
  definirLider(grupoId: string, liderId: string): Promise<void>;
  removerGrupo(id: string): Promise<void>;
  adicionarAlimento(d: { nome: string; quantidade: number; unidade: string; casaOracao: string }): Promise<void>;
  removerAlimento(id: string): Promise<void>;
  marcarDuvidaRespondida(id: string): Promise<void>;
  reabrirDuvida(id: string): Promise<void>;
  atualizarSaldo(valor: number): Promise<void>;
  salvarPerfil(d: { nome: string; telefone: string }): Promise<void>;
  alterarSenha(senha: string): Promise<void>;
}

interface Contexto { estado: Estado; acoes: AcoesResponsavel; recarregar(): Promise<void> }

const Ctx = createContext<Contexto | null>(null);

type Funcao = keyof Database["public"]["Functions"];
type ErroBanco = { message: string; code?: string };
type Resposta<T> = { data: T; error: ErroBanco | null };

const falha = (e: ErroBanco) => Object.assign(new Error(e.message), { code: e.code });

function conferir<T>({ data, error }: Resposta<T>): T {
  if (error) throw falha(error);
  return data;
}

async function chamar<N extends Funcao>(nome: N, args: Database["public"]["Functions"][N]["Args"]) {
  const { data, error } = await supabase.rpc(nome, args as never);
  if (error) throw falha(error);
  return data as Database["public"]["Functions"][N]["Returns"];
}

const TABELAS_AO_VIVO = [
  "pessoas", "voluntarios", "alimentos", "grupos", "grupo_voluntarios", "visitas", "visita_cesta_itens", "visita_presencas",
] as const;

type Dados = Omit<Linhas, "responsavel">;

async function buscar(): Promise<Dados> {
  const r = await Promise.all([
    supabase.from("pessoas").select("*").order("nome"),
    supabase.from("voluntarios").select("*").order("nome"),
    supabase.from("alimentos").select("*").order("nome"),
    supabase.from("grupos").select("*").order("nome"),
    supabase.from("grupo_voluntarios").select("*"),
    supabase.from("visitas").select("*").order("created_at", { ascending: false }),
    supabase.from("visita_cesta_itens").select("*"),
    supabase.from("visita_presencas").select("*"),
    supabase.from("perfis").select("id, nome"),
    supabase.from("pessoas_pendentes").select("*").order("created_at", { ascending: false }),
    supabase.from("voluntarios_pendentes").select("*").order("created_at", { ascending: false }),
    supabase.from("duvidas").select("*").order("created_at", { ascending: false }),
    supabase.from("configuracoes_financeiras").select("*").eq("id", true).maybeSingle(),
  ]);
  const erro = r.find((x) => x.error)?.error;
  if (erro) throw falha(erro);
  const [pessoas, voluntarios, alimentos, grupos, grupoVoluntarios, visitas, cestaItens, presencas, perfis, pessoasPendentes, voluntariosPendentes, duvidas, config] = r;
  return {
    pessoas: pessoas.data ?? [], voluntarios: voluntarios.data ?? [], alimentos: alimentos.data ?? [], grupos: grupos.data ?? [],
    grupo_voluntarios: grupoVoluntarios.data ?? [], visitas: visitas.data ?? [], visita_cesta_itens: cestaItens.data ?? [],
    visita_presencas: presencas.data ?? [], perfis: perfis.data ?? [], pessoas_pendentes: pessoasPendentes.data ?? [],
    voluntarios_pendentes: voluntariosPendentes.data ?? [], duvidas: duvidas.data ?? [], configuracoes_financeiras: config.data,
  };
}

const tabelaDoPedido = (tipo: TipoPedido) => (tipo === "pessoa" ? "pessoas_pendentes" : "voluntarios_pendentes");

const linhaVoluntario = (d: DadosVoluntario) => ({
  nome: d.nome.trim(), telefone: d.telefone.trim(), idade: d.idade, casa_oracao: d.casaOracao.trim(), disponibilidade: d.disponibilidade.trim(),
  possui_carro: d.possuiCarro, pode_controlar_alimentos: d.controlaAlimentos,
});

const linhaPessoa = (d: NovaPessoa) => ({ nome: d.nome.trim(), telefone: d.telefone.trim(), endereco: d.endereco.trim(), observacoes: d.situacao.trim() });

export function AreaResponsavelProvider({ children }: { children: ReactNode }) {
  const { user, perfil, refreshPerfil } = useAuth();
  const [dados, setDados] = useState<Dados | null>(null);
  const [falhou, setFalhou] = useState(false);
  const pedido = useRef(0);

  // Só a resposta do pedido mais novo entra: uma recarga velha que chega depois é descartada.
  const recarregar = useCallback(async () => {
    const meu = ++pedido.current;
    const novos = await buscar();
    if (meu === pedido.current) setDados(novos);
  }, []);

  const carregar = useCallback(() => {
    setFalhou(false);
    recarregar().catch(() => setFalhou(true));
  }, [recarregar]);

  useEffect(carregar, [carregar]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    // ponytail: falha de recarga ao vivo é ignorada; a próxima mudança ou ação busca de novo.
    const agendar = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { recarregar().catch(() => {}); }, 250);
    };
    let canal = supabase.channel("responsavel-sync");
    for (const table of TABELAS_AO_VIVO) canal = canal.on("postgres_changes", { event: "*", schema: "public", table }, agendar);
    canal.subscribe();
    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(canal);
    };
  }, [recarregar]);

  const estado = useMemo(() => dados && converterEstado({
    ...dados,
    responsavel: { nome: perfil?.nome ?? "", telefone: perfil?.telefone ?? "", email: user?.email ?? "" },
  }), [dados, perfil, user]);
  const estadoRef = useRef(estado);
  estadoRef.current = estado;
  const userId = user?.id;

  const acoes = useMemo<AcoesResponsavel>(() => {
    // O que foi salvo ficou salvo: se só a recarga falhar, a ação não vira erro (evita gravar duas vezes).
    const depois = () => recarregar().catch(() => {});
    const feito = async <T,>(p: PromiseLike<Resposta<T>>) => { conferir(await p); await depois(); };

    return {
      aprovarPessoa: async (id) => {
        const pessoa = await chamar("aprovar_pessoa_pendente", { p_id: id });
        await depois();
        return pessoa.id;
      },
      aprovarVoluntario: async (id) => {
        const codigo = generateAccessCode();
        await chamar("aprovar_voluntario_pendente", { p_id: id, p_codigo: codigo });
        await depois();
        return codigo;
      },
      deixarEmAnalise: (tipo, id) => feito(supabase.from(tabelaDoPedido(tipo)).update({ status: "recusado" }).eq("id", id)),
      devolverParaPendentes: (tipo, id) => feito(supabase.from(tabelaDoPedido(tipo)).update({ status: "pendente" }).eq("id", id)),
      excluirPedido: async (tipo, id) => {
        // Só pedido em Ver depois: se outra pessoa aprovou ou devolveu nesse meio tempo, não apaga.
        const linhas = conferir(await supabase.from(tabelaDoPedido(tipo)).delete().eq("id", id).eq("status", "recusado").select("id"));
        if (!linhas?.length) throw new Error("Solicitação não encontrada");
        await depois();
      },

      marcarVisita: async (d) => {
        const visita = conferir(await supabase.from("visitas").insert({
          pessoa_id: d.pessoaId, grupo_id: d.grupoId, data_marcada: d.data || null, hora_marcada: d.hora || null,
        }).select("id").single());
        await depois();
        return visita!.id; // single() já falha sem linha
      },
      removerVisita: async (id) => {
        // Só visita ainda marcada: se alguém registrou nesse meio tempo, não apaga o registro.
        const linhas = conferir(await supabase.from("visitas").delete().eq("id", id).eq("realizada", false).eq("nao_realizada", false).select("id"));
        if (!linhas?.length) throw new Error("Essa visita não está mais registrada.");
        await depois();
      },
      definirItemCesta: async (visitaId, alimentoId, quantidade) => {
        await chamar("definir_item_cesta", { p_visita_id: visitaId, p_alimento_id: alimentoId, p_quantidade: quantidade });
        await depois();
      },
      registrarVisita: async (id, r) => {
        await chamar("finalizar_visita", {
          p_visita_id: id, p_data_visita: r.data || null, p_observacoes: r.relato, p_pedido_oracao: r.pedidoOracao, p_cesta_entregue: r.cestaEntregue,
        });
        await depois();
      },
      marcarNaoRealizada: async (id, motivo) => {
        await chamar("marcar_visita_nao_realizada", { p_visita_id: id, p_motivo: motivo });
        await depois();
      },
      editarRegistro: async (id, r) => {
        // Sem cesta_entregue: mudar a entrega mexeria no estoque; para isso, desfazer e registrar de novo.
        const mudou = { observacoes: r.relato, pedido_oracao: r.pedidoOracao, data_visita: r.data || null } as TablesUpdate<"visitas">;
        const linhas = conferir(await supabase.from("visitas").update(mudou).eq("id", id).eq("realizada", true).select("id"));
        if (!linhas?.length) throw new Error("Essa visita não está mais registrada.");
        await depois();
      },
      desfazerRegistro: async (id) => {
        await chamar("reabrir_visita", { p_visita_id: id });
        await depois();
      },

      cadastrarPessoa: (d) => feito(supabase.from("pessoas").insert(linhaPessoa(d))),
      editarPessoa: (id, d) => feito(supabase.from("pessoas").update(linhaPessoa(d)).eq("id", id)),
      removerPessoa: (id) => feito(supabase.from("pessoas").delete().eq("id", id)),

      cadastrarVoluntario: async (d) => {
        const codigo = generateAccessCode();
        await feito(supabase.from("voluntarios").insert({ ...linhaVoluntario(d), codigo, eh_lider: false }));
        return codigo;
      },
      editarVoluntario: (id, d) => feito(supabase.from("voluntarios").update(linhaVoluntario(d)).eq("id", id)),
      moverVoluntarioParaAnalise: async (id) => {
        await chamar("mover_voluntario_para_analise", { p_id: id });
        await depois();
      },
      alternarPresenca: (visitaId, voluntarioId) => {
        const presente = estadoRef.current?.visitas.find((v) => v.id === visitaId)?.presentes?.includes(voluntarioId);
        if (presente) return feito(supabase.from("visita_presencas").delete().eq("visita_id", visitaId).eq("voluntario_id", voluntarioId));
        return (async () => {
          const { error } = await supabase.from("visita_presencas").insert({ visita_id: visitaId, voluntario_id: voluntarioId });
          // 23505: já estava marcada (o líder marcou antes da nossa recarga); o resultado é o mesmo.
          if (error && error.code !== "23505") throw falha(error);
          await depois();
        })();
      },

      criarGrupo: async (nome, voluntarioIds, liderId) => {
        await chamar("salvar_grupo", { p_id: crypto.randomUUID(), p_nome: nome.trim(), p_lider_id: liderId || null, p_voluntario_ids: voluntarioIds });
        await depois();
      },
      definirLider: async (grupoId, liderId) => {
        const grupo = estadoRef.current?.grupos.find((g) => g.id === grupoId);
        if (!grupo) throw new Error("Grupo não encontrado.");
        await chamar("salvar_grupo", { p_id: grupoId, p_nome: grupo.nome, p_lider_id: liderId, p_voluntario_ids: grupo.voluntarioIds });
        await depois();
      },
      removerGrupo: (id) => feito(supabase.from("grupos").delete().eq("id", id)),

      // inserido_por vem do default do banco (o admin logado).
      adicionarAlimento: (d) => feito(supabase.from("alimentos").insert({
        nome: d.nome.trim(), quantidade: d.quantidade, unidade: d.unidade.trim(), casa_oracao: d.casaOracao.trim(), data_entrada: hojeISO(),
      })),
      removerAlimento: (id) => feito(supabase.from("alimentos").delete().eq("id", id)),

      marcarDuvidaRespondida: (id) => feito(supabase.from("duvidas").update({ status: "respondida" }).eq("id", id)),
      reabrirDuvida: (id) => feito(supabase.from("duvidas").update({ status: "pendente" }).eq("id", id)),
      atualizarSaldo: async (valor) => {
        await chamar("definir_saldo_mercado_pago", { p_valor: valor });
        await depois();
      },
      salvarPerfil: async ({ nome, telefone }) => {
        if (!userId) throw new Error("Sessão encerrada.");
        conferir(await supabase.from("perfis").update({ nome: nome.trim(), telefone: telefone.trim() }).eq("id", userId));
        await refreshPerfil();
        await depois();
      },
      alterarSenha: async (senha) => {
        const { error } = await supabase.auth.updateUser({ password: senha });
        if (error) throw falha(error);
      },
    };
  }, [recarregar, refreshPerfil, userId]);

  const valor = useMemo(() => estado && { estado, acoes, recarregar }, [estado, acoes, recarregar]);

  if (!valor && falhou) {
    return (
      <div className="flex flex-col items-start gap-3 p-4">
        <p role="alert">Não foi possível carregar. Confira a internet.</p>
        <BotaoPrincipal onClick={carregar}>Tentar de novo</BotaoPrincipal>
      </div>
    );
  }
  if (!valor) return <Esqueleto rotulo="Carregando o painel" />;
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useAreaResponsavel(): Contexto {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAreaResponsavel fora do AreaResponsavelProvider");
  return c;
}

export function useAreaResponsavelSeHouver(): Contexto | null {
  return useContext(Ctx);
}
