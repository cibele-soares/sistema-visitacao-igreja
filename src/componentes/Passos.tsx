// Sem total (o caminho ainda não foi escolhido): só "Passo 1", sem barra, para o total não mudar no meio.
export function Passos({ atual, total }: { atual: number; total?: number }) {
  const rotulo = total ? `Passo ${atual} de ${total}` : `Passo ${atual}`;
  return (
    <div role="progressbar" aria-label={rotulo} aria-valuenow={atual} aria-valuemin={1} aria-valuemax={total} className="flex flex-col gap-2">
      <span className="text-apoio font-bold text-secundario" aria-hidden="true">{rotulo}</span>
      {total ? (
        <div className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`h-2.5 flex-1 rounded-botao ${i < atual ? 'bg-primaria' : 'border border-borda bg-superficie'}`} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
