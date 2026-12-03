import { CheckCircle, Clock, XCircle, type Icon } from '@/componentes/icones';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CartaoVisita } from '@/componentes/CartaoVisita';
import { Pagina } from '@/componentes/Pagina';
import type { StatusVisita } from '@/dados/tipos';
import { pessoaDaVisita, useAreaVoluntario } from '@/dados/voluntario/AreaVoluntario';
import { ordenarVisitas } from './visitas';

const FILTROS: { status: StatusVisita; rotulo: string; icone: Icon; cor: string }[] = [
  { status: 'falta', rotulo: 'Faltam', icone: Clock, cor: 'border-alerta text-alerta' },
  { status: 'feita', rotulo: 'Feitas', icone: CheckCircle, cor: 'border-sucesso text-sucesso' },
  { status: 'nao_feita', rotulo: 'Não feitas', icone: XCircle, cor: 'border-perigo text-perigo' },
];

// Vindo do sucesso do registro: abre já no filtro da visita que acabou de ser registrada.
const MOSTRAR: Record<string, StatusVisita> = { feitas: 'feita', 'nao-feitas': 'nao_feita' };

export function MinhasVisitas() {
  const { area } = useAreaVoluntario();
  const [params] = useSearchParams();
  const [filtro, setFiltro] = useState<StatusVisita>(MOSTRAR[params.get('mostrar') ?? ''] ?? 'falta');
  const lista = ordenarVisitas(area.visitas.filter((v) => v.status === filtro));

  return (
    <Pagina titulo="Minhas visitas">
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Mostrar visitas">
        {FILTROS.map(({ status, rotulo, icone: Icone, cor }) => (
          <button
            key={status}
            type="button"
            aria-pressed={filtro === status}
            onClick={() => setFiltro(status)}
            className={`flex min-h-toque flex-col items-center justify-center gap-1 rounded-botao border-2 px-1 text-apoio font-bold ${
              filtro === status ? 'border-primaria bg-primaria text-sobre-primaria' : `bg-cartao ${cor}`
            }`}
          >
            <Icone className="h-6 w-6" aria-hidden="true" />
            {rotulo}
          </button>
        ))}
      </div>
      {lista.length === 0 ? (
        <p className="text-corpo text-secundario">Nenhuma visita aqui.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {lista.map((visita) => (
            <CartaoVisita key={visita.id} visita={visita} pessoa={pessoaDaVisita(area, visita)} para={`/app/visitas/${visita.id}`} />
          ))}
        </div>
      )}
    </Pagina>
  );
}
