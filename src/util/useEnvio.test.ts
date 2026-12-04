import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { ERRO_REDE } from "@/dados/responsavel/erros";
import { useEnvio } from "./useEnvio";

describe("useEnvio", () => {
  it("dois toques seguidos chamam a função uma vez", async () => {
    const fn = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useEnvio());
    let respostas: boolean[] = [];
    await act(async () => {
      respostas = await Promise.all([result.current.enviar(fn), result.current.enviar(fn)]);
    });
    expect(fn).toHaveBeenCalledTimes(1);
    expect(respostas).toEqual([true, false]);
    expect(result.current.enviando).toBe(false);
  });

  it("falha vira a frase de rede e o botão volta a funcionar", async () => {
    const { result } = renderHook(() => useEnvio());
    let ok = true;
    await act(async () => { ok = await result.current.enviar(() => Promise.reject(new Error("Failed to fetch"))); });
    expect(ok).toBe(false);
    expect(result.current.erro).toBe(ERRO_REDE);
    act(() => result.current.limparErro());
    expect(result.current.erro).toBe("");
    const fn = vi.fn().mockResolvedValue(undefined);
    await act(async () => { ok = await result.current.enviar(fn); });
    expect(ok).toBe(true);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
