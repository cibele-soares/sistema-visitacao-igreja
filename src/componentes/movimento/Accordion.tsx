import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Children, cloneElement, createContext, isValidElement, useContext, useId, useState, type ReactElement, type ReactNode } from 'react';

// Adaptado de Motion Primitives (Accordion, MIT): sem cn/variants configuráveis, com aria-controls e id.
interface Contexto {
  aberto: string | null;
  alternar: (valor: string) => void;
}
const ContextoAccordion = createContext<Contexto | null>(null);
const useAccordion = () => {
  const c = useContext(ContextoAccordion);
  if (!c) throw new Error('Use dentro de <Accordion>');
  return c;
};

interface Interno {
  value?: string;
  idBase?: string;
}

export function Accordion({ children, className = '' }: { children: ReactNode; className?: string }) {
  const [aberto, setAberto] = useState<string | null>(null);
  return (
    <ContextoAccordion.Provider value={{ aberto, alternar: (v) => setAberto((a) => (a === v ? null : v)) }}>
      <div className={className}>{children}</div>
    </ContextoAccordion.Provider>
  );
}

export function AccordionItem({ value, children, className = '' }: { value: string; children: ReactNode; className?: string }) {
  const idBase = useId();
  return (
    <div className={className}>
      {Children.map(children, (filho) => (isValidElement(filho) ? cloneElement(filho as ReactElement<Interno>, { value, idBase }) : filho))}
    </div>
  );
}

export function AccordionTrigger({ children, className = '', ...interno }: { children: ReactNode; className?: string } & Interno) {
  const { aberto, alternar } = useAccordion();
  const expandido = aberto === interno.value;
  return (
    <button
      type="button"
      id={`${interno.idBase}-gatilho`}
      aria-expanded={expandido}
      aria-controls={expandido ? `${interno.idBase}-conteudo` : undefined}
      onClick={() => interno.value !== undefined && alternar(interno.value)}
      className={`group ${className}`}
      data-aberto={expandido || undefined}
    >
      {children}
    </button>
  );
}

export function AccordionContent({ children, className = '', ...interno }: { children: ReactNode; className?: string } & Interno) {
  const { aberto } = useAccordion();
  const reduzir = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {aberto === interno.value && (
        <motion.div
          id={`${interno.idBase}-conteudo`}
          role="region"
          aria-labelledby={`${interno.idBase}-gatilho`}
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={reduzir ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
          className={`overflow-hidden ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
