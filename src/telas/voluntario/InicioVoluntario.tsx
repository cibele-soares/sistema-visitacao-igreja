import { CheckCircle, Clock, MapPin, XCircle, type Icon } from '@/componentes/icones';
import { Portas } from '@/componentes/Portas';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { Pagina } from '@/componentes/Pagina';
import { pessoaDaVisita, useAreaVoluntario } from '@/dados/voluntario/AreaVoluntario';
import { formatarDataLonga, hojeISO, quandoVisita } from '@/util/datas';
import { proximaVisita } from './visitas';

function Resumo({ icone: Icone, numero, palavra, rotulo, cor }: { icone: Icon; numero: number; palavra: string; rotulo: string; cor: string }) {
  return (
    <div role="group" aria-label={rotulo} className="flex flex-col items-center gap-1 bg-cartao px-2 py-3">
      <span className="text-tela leading-none" aria-hidden="true">{numero}</span>
      <span className={`flex items-center gap-1 text-apoio font-bold ${cor}`} aria-hidden="true">
        <Icone className="h-5 w-5 shrink-0" aria-hidden="true" />
        {palavra}
      </span>
    </div>
  );
}

export function InicioVoluntario() {
  const { area } = useAreaVoluntario();
  const { voluntario, visitas } = area;
  const proxima = proximaVisita(visitas);
  const pessoa = proxima && pessoaDaVisita(area, proxima);
  const faltam = visitas.filter((v) => v.status === 'falta').length;
  const feitas = visitas.filter((v) => v.status === 'feita').length;
  const naoFeitas = visitas.filter((v) => v.status === 'nao_feita').length;
  const plural = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;

  return (
    <Pagina titulo={`Olá, ${voluntario.nome.split(' ')[0]}`}>
      <p className="text-corpo text-secundario">{formatarDataLonga(hojeISO())}</p>

      <section aria-labelledby="proxima" className="flex flex-col gap-4 rounded-cartao border-2 border-primaria bg-cartao p-4">
        <h2 id="proxima" className="text-secao">Sua próxima visita</h2>
        {proxima && pessoa ? (
          <>
            <p className="text-titulo">{pessoa.nome}</p>
            <p className="text-corpo text-secundario">
              {quandoVisita(proxima.data, proxima.hora)}{pessoa.bairro && ` · ${pessoa.bairro}`}
            </p>
            {/* Um botão só: o registro fica no fim do detalhe, depois de ver endereço e telefone. */}
            <BotaoPrincipal icone={MapPin} para={`/app/visitas/${proxima.id}`}>Ver endereço e telefone</BotaoPrincipal>
          </>
        ) : (
          <p className="text-corpo">Você não tem visitas marcadas. Fale com o líder do seu grupo.</p>
        )}
      </section>

      <section className="grid grid-cols-3 gap-[2px] overflow-hidden rounded-cartao border-2 border-borda bg-superficie" aria-label="Resumo das visitas">
        <Resumo icone={Clock} numero={faltam} palavra="Faltam" rotulo={plural(faltam, 'visita falta', 'visitas faltam')} cor="text-alerta" />
        <Resumo icone={CheckCircle} numero={feitas} palavra="Feitas" rotulo={plural(feitas, 'visita feita', 'visitas feitas')} cor="text-sucesso" />
        <Resumo icone={XCircle} numero={naoFeitas} palavra="Não feitas" rotulo={plural(naoFeitas, 'visita não feita', 'visitas não feitas')} cor="text-perigo" />
      </section>

      <section aria-labelledby="luzes" className="flex flex-col justify-between gap-3 rounded-cartao bg-primaria p-4 text-sobre-primaria">
        <div className="flex flex-col gap-1">
          <h2 id="luzes" className="text-secao">{feitas === 1 ? '1 porta aberta por você' : `${feitas} portas abertas por você`}</h2>
          <p className="text-corpo">Cada visita registrada abre uma porta nesta rua.</p>
        </div>
        <Portas abertas={feitas} className="w-full" />
      </section>
    </Pagina>
  );
}
