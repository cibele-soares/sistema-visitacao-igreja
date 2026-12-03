import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import { Esqueleto } from "@/componentes/Esqueleto";
import type { Alimento, Pessoa, Visita } from "@/dados/tipos";
import { hojeISO } from "@/util/datas";
import { converterArea, type AreaVoluntario } from "./converter";
import { lerTokenVoluntario, limparSessaoVoluntario, sessaoVoluntarioExpirou } from "./sessao";

export interface AcoesVoluntario {
  registrarVisita(visitaId: string, r: { cestaEntregue: boolean; relato: string; pedidoOracao: string }): Promise<void>;
  marcarNaoRealizada(visitaId: string, motivo: string): Promise<void>;
  alternarPresenca(visitaId: string, voluntarioId: string): Promise<void>;
  adicionarAlimento(d: { nome: string; quantidade: number; unidade: string; casaOracao: string }): Promise<void>;
  sair(): Promise<void>;
}

interface Contexto { area: AreaVoluntario; meusAlimentos: Alimento[]; acoes: AcoesVoluntario }

const Ctx = createContext<Contexto | null>(null);

type Funcao = keyof Database["public"]["Functions"];
type ArgsSemToken<N extends Funcao> = Omit<Database["public"]["Functions"][N]["Args"], "p_token">;

export function converterAlimentos(json: unknown): Alimento[] {
  const info = json as { podeControlarAlimentos?: unknown; meusAlimentos?: unknown } | null;
  if (!info || typeof info.podeControlarAlimentos !== "boolean" || !Array.isArray(info.meusAlimentos)) {
    throw new Error("Resposta inválida do servidor.");
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return info.meusAlimentos.map((a: any): Alimento => ({
    id: a.id, nome: a.nome, quantidade: a.quantidade, unidade: a.unidade, casaOracao: a.casaOracao ?? "", entrada: a.dataEntrada,
  }));
}

export function AreaVoluntarioProvider({ children }: { children: ReactNode }) {
  // O token é lido uma vez: a sessão só some por ação nossa (que navega embora).
  const [{ token, venceu }] = useState(() => { const venceu = sessaoVoluntarioExpirou(); return { token: lerTokenVoluntario(), venceu }; });
  const navigate = useNavigate();
  const [area, setArea] = useState<AreaVoluntario | null>(null);
  const [meusAlimentos, setMeusAlimentos] = useState<Alimento[]>([]);
  const [falha, setFalha] = useState<string | null>(null);
  const tokenRef = useRef(token ?? "");
  // navigate muda a cada rota; em ref, expirou e chamar ficam estáveis e a área carrega uma vez só.
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  const expirou = useCallback(() => {
    limparSessaoVoluntario();
    navigateRef.current("/entrar", { replace: true, state: { aviso: "Sua sessão terminou. Digite o código de novo." } });
  }, []);

  // Chama a RPC; sessão vencida vira navegação, outro erro chega a quem chamou.
  const chamar = useCallback(async <N extends Funcao>(nome: N, params: ArgsSemToken<N>): Promise<Json> => {
    const { data, error } = await supabase.rpc(nome, { p_token: tokenRef.current, ...params } as Database["public"]["Functions"][N]["Args"]);
    if (error) {
      if (error.message?.includes("Sessão inválida ou expirada")) expirou();
      throw new Error(error.message);
    }
    return data as Json;
  }, [expirou]);

  useEffect(() => {
    if (!token) return;
    let vivo = true;
    Promise.all([chamar("voluntario_area", {}), chamar("voluntario_alimentos_info", {})])
      .then(([a, info]) => {
        if (!vivo) return;
        setArea(converterArea(a));
        setMeusAlimentos(converterAlimentos(info));
      })
      .catch(() => vivo && setFalha("Não foi possível carregar suas visitas. Confira a internet e tente de novo."));
    return () => { vivo = false; };
  }, [token, chamar]);

  const acoes = useMemo<AcoesVoluntario>(() => {
    const trocarArea = async <N extends Funcao>(nome: N, params: ArgsSemToken<N>) => setArea(converterArea(await chamar(nome, params)));
    return {
      registrarVisita: (visitaId, r) => trocarArea("voluntario_finalizar_visita", {
        p_visita_id: visitaId, p_data_visita: hojeISO(), p_observacoes: r.relato, p_pedido_oracao: r.pedidoOracao, p_cesta_entregue: r.cestaEntregue,
      }),
      marcarNaoRealizada: (visitaId, motivo) => trocarArea("voluntario_marcar_visita_nao_realizada", { p_visita_id: visitaId, p_motivo: motivo }),
      alternarPresenca: (visitaId, voluntarioId) => trocarArea("voluntario_alternar_presenca", { p_visita_id: visitaId, p_voluntario_id: voluntarioId }),
      adicionarAlimento: async (d) => {
        setMeusAlimentos(converterAlimentos(await chamar("voluntario_criar_alimento", {
          p_nome: d.nome, p_quantidade: d.quantidade, p_unidade: d.unidade, p_casa_oracao: d.casaOracao,
        })));
      },
      sair: async () => {
        try {
          await supabase.rpc("voluntario_logout", { p_token: tokenRef.current });
        } finally {
          limparSessaoVoluntario();
        }
      },
    };
  }, [chamar]);

  if (!token) return <Navigate to="/entrar" replace state={venceu ? { aviso: "Sua sessão terminou. Digite o código de novo." } : undefined} />;
  if (falha) {
    return (
      <div className="flex flex-col items-start gap-3 p-4">
        <p role="alert">{falha}</p>
        <Link to="/entrar" className="font-bold underline">Entrar de novo</Link>
      </div>
    );
  }
  if (!area) return <Esqueleto rotulo="Carregando suas visitas" />;
  return <Ctx.Provider value={{ area, meusAlimentos, acoes }}>{children}</Ctx.Provider>;
}

export function useAreaVoluntario(): Contexto {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAreaVoluntario fora do AreaVoluntarioProvider");
  return c;
}

export function pessoaDaVisita(area: AreaVoluntario, visita: Visita): Pessoa {
  return area.pessoas.find((p) => p.id === visita.pessoaId) ?? { id: "", nome: "Pessoa não encontrada", telefone: "", endereco: "", bairro: "", situacao: "" };
}
