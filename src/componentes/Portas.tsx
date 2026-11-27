const ALTURAS = [74, 98, 66, 90, 80, 104];
const ORDEM = [2, 4, 0, 5, 1, 3];

// Ilustração da marca: uma rua de casas; cada visita feita abre uma porta (luz amarela lá dentro).
// Decorativa: o número de visitas aparece em texto ao lado.
export function Portas({ abertas, className = '' }: { abertas: number; className?: string }) {
  const portasAbertas = new Set(ORDEM.slice(0, Math.max(0, Math.min(abertas, ORDEM.length))));
  return (
    <svg viewBox="0 0 324 170" className={className} aria-hidden="true" focusable="false">
      {ALTURAS.map((h, i) => {
        const x = i * 54 + 3;
        const topo = 170 - h;
        const porta = x + 15;
        const aberta = portasAbertas.has(i);
        return (
          <g key={x}>
            <path d={`M${x} 170V${topo + 18}L${x + 24} ${topo}L${x + 48} ${topo + 18}V170Z`} fill="var(--cor-casa)" />
            {aberta ? (
              <>
                <rect x={porta} y={136} width="18" height="34" fill="var(--cor-destaque)" />
                <path d={`M${porta} 136L${porta - 7} 140V170H${porta}Z`} fill="var(--cor-texto)" />
              </>
            ) : (
              <>
                <rect x={porta} y={136} width="18" height="34" fill="var(--cor-texto)" />
                <rect x={porta + 12} y={152} width="3" height="3" fill="var(--cor-destaque)" />
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
