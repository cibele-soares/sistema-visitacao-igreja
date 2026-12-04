import { CaretRight, Package } from '@/componentes/icones';
import type { Pessoa, Visita } from '@/dados/tipos';
import { formatarDataCurta } from '@/util/datas';
import { BotaoPrincipal } from './BotaoPrincipal';
import { Etiqueta, EtiquetaStatus } from './Etiqueta';

export function CartaoVisita({ visita, pessoa, para }: { visita: Visita; pessoa: Pessoa; para: string }) {
  return (
    <article className="flex flex-col gap-3 rounded-cartao border-2 border-borda bg-cartao p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-titulo">{pessoa.nome}</h2>
        <div className="flex flex-wrap gap-2">
          <EtiquetaStatus status={visita.status} />
          {visita.registro && (
            <Etiqueta tipo={visita.registro.cestaEntregue ? 'sucesso' : 'info'} icone={Package}>
              {visita.registro.cestaEntregue ? 'Cesta entregue' : 'Cesta não entregue'}
            </Etiqueta>
          )}
        </div>
      </div>
      <p className="text-corpo text-secundario">
        {formatarDataCurta(visita.data)} às {visita.hora}
        {pessoa.bairro && ` · ${pessoa.bairro}`}
      </p>
      <BotaoPrincipal variante="secundario" icone={CaretRight} para={para}>Abrir visita</BotaoPrincipal>
    </article>
  );
}
