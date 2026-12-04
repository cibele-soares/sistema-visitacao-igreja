import { useCallback, useRef, useState } from "react";
import { textoDoErro } from "@/dados/responsavel/erros";

// Envia uma vez só: dois toques antes da tela re-renderizar chamam `fn` uma vez. Devolve true se deu certo.
export function useEnvio() {
  const ocupado = useRef(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  const enviar = useCallback(async (fn: () => Promise<void>): Promise<boolean> => {
    if (ocupado.current) return false;
    ocupado.current = true;
    setEnviando(true);
    setErro("");
    try {
      await fn();
      return true;
    } catch (e) {
      setErro(textoDoErro(e));
      return false;
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  }, []);

  const limparErro = useCallback(() => setErro(""), []);
  return { enviando, erro, enviar, limparErro };
}
