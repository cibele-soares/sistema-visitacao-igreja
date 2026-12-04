import { describe, it, expect, vi } from "vitest";
import { supabase } from "@/integrations/supabase/client";
import { indicarFamilia, solicitarVoluntariado, enviarDuvida } from "./pedidos-publicos";

function comInsert(error: { message: string } | null = null) {
  const insert = vi.fn().mockResolvedValue({ error });
  vi.mocked(supabase.from).mockReturnValueOnce({ insert } as never);
  return insert;
}

describe("pedidos públicos", () => {
  it("indicarFamilia grava em pessoas_pendentes", async () => {
    const insert = comInsert();
    const d = { nome: "Ana", telefone: "16999990000", endereco: "Rua A, 1", observacoes: "Precisa de cesta" };
    await indicarFamilia(d);
    expect(supabase.from).toHaveBeenLastCalledWith("pessoas_pendentes");
    expect(insert).toHaveBeenCalledWith(d);
  });

  it("solicitarVoluntariado converte para as colunas do banco", async () => {
    const insert = comInsert();
    await solicitarVoluntariado({
      nome: "João", telefone: "16988880000", idade: 40, casaOracao: "Vale Verde", disponibilidade: "Sábado", possuiCarro: true,
    });
    expect(supabase.from).toHaveBeenLastCalledWith("voluntarios_pendentes");
    expect(insert).toHaveBeenCalledWith({
      nome: "João", telefone: "16988880000", idade: 40, casa_oracao: "Vale Verde", disponibilidade: "Sábado", possui_carro: true,
    });
  });

  it("enviarDuvida grava em duvidas", async () => {
    const insert = comInsert();
    const d = { nome: "Maria", telefone: "16977770000", mensagem: "Como ajudar?" };
    await enviarDuvida(d);
    expect(supabase.from).toHaveBeenLastCalledWith("duvidas");
    expect(insert).toHaveBeenCalledWith(d);
  });

  it("erro do banco vira exceção", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    comInsert({ message: "new row violates row-level security policy" });
    await expect(enviarDuvida({ nome: "M", telefone: "1", mensagem: "x" })).rejects.toThrow();
    expect(log).toHaveBeenCalledWith(expect.stringContaining("duvidas"), expect.objectContaining({ message: expect.any(String) }));
    log.mockRestore();
  });
});
