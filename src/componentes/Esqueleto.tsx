import { useEffect, useState } from 'react';

// ponytail: simula a latência de rede do protótipo (sem backend). Quando houver API, troque pelo estado real da requisição.
const ATRASO_MS = import.meta.env.MODE === 'test' ? 0 : 450;

export function useCarregando(): boolean {
  const [carregando, setCarregando] = useState(ATRASO_MS > 0);
  useEffect(() => {
    if (!carregando) return;
    const t = setTimeout(() => setCarregando(false), ATRASO_MS);
    return () => clearTimeout(t);
  }, [carregando]);
  return carregando;
}

export function Esqueleto({ linhas = 4, rotulo = 'Carregando' }: { linhas?: number; rotulo?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3">
      <span className="sr-only">{rotulo}…</span>
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} aria-hidden="true" className="flex animate-pulse flex-col gap-2 rounded-cartao border-2 border-superficie bg-cartao p-4">
          <span className="h-5 w-2/5 rounded-botao bg-superficie" />
          <span className="h-4 w-4/5 rounded-botao bg-superficie" />
        </div>
      ))}
    </div>
  );
}
