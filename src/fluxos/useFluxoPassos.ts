import { useState } from 'react';

export function useFluxoPassos<T extends object>(total: number, inicial: T, passoInicial = 1) {
  const [passo, setPasso] = useState(passoInicial);
  const [dados, setDados] = useState<T>(inicial);
  const [erro, setErro] = useState('');

  const atualizar = (parcial: Partial<T>) => {
    setDados((atual) => ({ ...atual, ...parcial }));
    setErro('');
  };

  const avancar = (validar?: (dados: T) => string | null): boolean => {
    const mensagem = validar?.(dados) ?? null;
    if (mensagem) {
      setErro(mensagem);
      return false;
    }
    setErro('');
    setPasso((atual) => Math.min(atual + 1, total));
    return true;
  };

  const voltar = () => {
    setErro('');
    setPasso((atual) => Math.max(atual - 1, 1));
  };

  const reiniciar = () => {
    setPasso(1);
    setDados(inicial);
    setErro('');
  };

  return { passo, total, dados, erro, atualizar, avancar, voltar, reiniciar, limparErro: () => setErro('') };
}
