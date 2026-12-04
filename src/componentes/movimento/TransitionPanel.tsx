import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

// Adaptado de Motion Primitives (TransitionPanel, MIT): recebe a chave da etapa em vez de uma lista de filhos.
// Desliza 24px e some/aparece: mostra que a etapa mudou. mode="wait": a etapa antiga sai antes da nova entrar.
// Com "reduzir movimento" a troca é direta (duração 0).
export function TransitionPanel({ chave, children, className = '' }: { chave: string | number; children: ReactNode; className?: string }) {
  const reduzir = useReducedMotion();
  return (
    <div className={`relative ${className}`}>
      <AnimatePresence initial={false} mode="wait">
        <motion.div
          key={chave}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={reduzir ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
          className="flex flex-col gap-6"
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
