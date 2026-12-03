import type { Visita } from '@/dados/tipos';

// Por data e hora; as sem dia marcado (data vazia) ficam por último.
export function ordenarVisitas(visitas: Visita[]): Visita[] {
  const chave = (v: Visita) => (v.data ? `0 ${v.data} ${v.hora}` : '1');
  return [...visitas].sort((a, b) => chave(a).localeCompare(chave(b)));
}

export function proximaVisita(visitas: Visita[]): Visita | undefined {
  return ordenarVisitas(visitas.filter((v) => v.status === 'falta'))[0];
}
