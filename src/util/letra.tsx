import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

interface Letra {
  maior: boolean;
  alternar: () => void;
}

const ContextoLetra = createContext<Letra>({ maior: false, alternar: () => {} });

export function LetraProvider({ children }: { children: ReactNode }) {
  const [maior, setMaior] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.letra = maior ? 'maior' : 'normal';
  }, [maior]);

  return (
    <ContextoLetra.Provider value={{ maior, alternar: () => setMaior((atual) => !atual) }}>
      {children}
    </ContextoLetra.Provider>
  );
}

export function useLetra(): Letra {
  return useContext(ContextoLetra);
}
