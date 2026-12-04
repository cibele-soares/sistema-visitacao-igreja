import { motion, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { useEffect } from 'react';

// Adaptado de Motion Primitives (AnimatedNumber, MIT): sempre <span>, sem motion.create a cada render.
export function AnimatedNumber({ value, className = '' }: { value: number; className?: string }) {
  const mola = useSpring(value, { stiffness: 200, damping: 30 });
  const texto = useTransform(mola, (atual) => Math.round(atual).toLocaleString('pt-BR'));
  const reduzir = useReducedMotion();
  useEffect(() => {
    mola.set(value);
  }, [mola, value]);
  // Com "reduzir movimento" o número aparece direto, sem a mola.
  if (reduzir) return <span className={`tabular-nums ${className}`}>{value.toLocaleString('pt-BR')}</span>;
  return <motion.span className={`tabular-nums ${className}`}>{texto}</motion.span>;
}
