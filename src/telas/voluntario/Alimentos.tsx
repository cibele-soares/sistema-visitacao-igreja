import { Plus } from '@/componentes/icones';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { Pagina } from '@/componentes/Pagina';
import { useAreaVoluntario } from '@/dados/voluntario/AreaVoluntario';

export function Alimentos() {
  const { meusAlimentos: lista } = useAreaVoluntario();

  return (
    <Pagina titulo="Alimentos">
      <BotaoPrincipal variante="destaque" icone={Plus} para="/app/alimentos/novo">Adicionar alimento</BotaoPrincipal>
      <h2 className="text-secao">Alimentos que cadastrei</h2>
      {lista.length === 0 ? (
        <p className="text-corpo text-secundario">Nenhum alimento ainda.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {lista.map((a) => (
            <li key={a.id} className="rounded-cartao border-2 border-borda bg-cartao p-4">
              <p className="text-titulo">{a.nome}</p>
              <p className="text-corpo text-secundario">{a.quantidade} {a.unidade}{a.casaOracao && ` · ${a.casaOracao}`}</p>
            </li>
          ))}
        </ul>
      )}
    </Pagina>
  );
}
