import { Crown, Phone, Warning } from '@/componentes/icones';
import { useState } from 'react';
import { Aviso } from '@/componentes/Aviso';
import { CaixaMarcar } from '@/componentes/Campo';
import { Etiqueta } from '@/componentes/Etiqueta';
import { Pagina } from '@/componentes/Pagina';
import { pessoaDaVisita, useAreaVoluntario } from '@/dados/voluntario/AreaVoluntario';
import { hojeISO, quandoVisita } from '@/util/datas';
import { linkTelefone } from './DetalheVisita';

export function MeuGrupo() {
  const { area, acoes } = useAreaVoluntario();
  const [salvando, setSalvando] = useState<string[]>([]);
  const [erro, setErro] = useState('');
  const eu = area.voluntario.id;
  const grupos = area.grupos.filter((g) => g.voluntarioIds.includes(eu));
  const colega = (id: string) => area.colegas.find((c) => c.id === id);
  const nome = (id: string) => colega(id)?.nome ?? 'Não informado';
  const hoje = hojeISO();

  const alternar = async (visitaId: string, voluntarioId: string) => {
    const chave = `${visitaId}:${voluntarioId}`;
    setErro('');
    setSalvando((s) => [...s, chave]);
    try {
      await acoes.alternarPresenca(visitaId, voluntarioId);
    } catch {
      setErro('Não foi possível salvar a presença. Tente de novo.');
    } finally {
      setSalvando((s) => s.filter((c) => c !== chave));
    }
  };

  return (
    <Pagina titulo="Meu grupo">
      {grupos.length === 0 && <p className="text-corpo">Você ainda não está em um grupo. Fale com um responsável.</p>}
      {erro && <Aviso tipo="perigo" icone={Warning}><p role="alert">{erro}</p></Aviso>}
      {grupos.map((grupo) => {
        const lider = grupo.liderId === eu;
        // Já aconteceu, é hoje ou não tem dia marcado: não dá para dizer quem foi antes da visita. Não feitas ficam de fora.
        const visitas = lider
          ? area.visitas
              .filter((v) => v.grupoId === grupo.id && (v.data === '' || v.data <= hoje) && v.status !== 'nao_feita')
              .sort((a, b) => `${b.data} ${b.hora}`.localeCompare(`${a.data} ${a.hora}`))
          : [];
        return (
          <div key={grupo.id} className="flex flex-col gap-6">
            <section aria-labelledby={`t-${grupo.id}`} className="flex flex-col gap-4 rounded-cartao border-2 border-borda bg-cartao p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id={`t-${grupo.id}`} className="text-secao">{grupo.nome}</h2>
                {lider && <Etiqueta tipo="info" icone={Crown}>Você é líder</Etiqueta>}
              </div>
              <p className="text-corpo">Líder: {nome(grupo.liderId)}</p>
              <div>
                <h3 className="text-titulo">Quem está no grupo</h3>
                <ul className="mt-2 flex flex-col gap-2">
                  {grupo.voluntarioIds.map((id) => {
                    const telefone = colega(id)?.telefone ?? '';
                    return (
                      <li key={id} className="flex flex-wrap items-center justify-between gap-2 rounded-botao bg-superficie px-3 py-2">
                        <span className="flex flex-col">
                          <span className="text-corpo font-bold">{nome(id)}{id === eu ? ' (você)' : ''}</span>
                          {telefone && <span className="text-apoio text-secundario">{telefone}</span>}
                        </span>
                        {id !== eu && telefone && (
                          <a href={linkTelefone(telefone)} className="flex min-h-toque items-center gap-2 rounded-botao border-2 border-primaria bg-cartao px-3 text-corpo font-bold text-primaria">
                            <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />Ligar<span className="sr-only"> para {nome(id)}</span>
                          </a>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </section>

            {lider && (
              <section aria-labelledby={`t-visitas-${grupo.id}`} className="flex flex-col gap-3">
                <h2 id={`t-visitas-${grupo.id}`} className="text-secao">Visitas do grupo</h2>
                <p className="text-corpo text-secundario">Marque quem foi em cada visita.</p>
                {visitas.length === 0 && <p className="text-corpo text-secundario">Nenhuma visita do grupo até hoje.</p>}
                {visitas.map((v) => (
                  <fieldset key={v.id} className="flex flex-col gap-2 rounded-cartao border-2 border-borda bg-cartao p-4">
                    <legend className="float-left mb-1 text-titulo">Quem foi na visita a {pessoaDaVisita(area, v).nome}?</legend>
                    <p className="clear-left text-corpo text-secundario">{quandoVisita(v.data, v.hora)}</p>
                    {grupo.voluntarioIds.map((id) => (
                      <CaixaMarcar
                        key={id}
                        rotulo={nome(id)}
                        marcado={(v.presentes ?? []).includes(id)}
                        desabilitado={salvando.includes(`${v.id}:${id}`)}
                        aoMudar={() => alternar(v.id, id)}
                      />
                    ))}
                  </fieldset>
                ))}
              </section>
            )}
          </div>
        );
      })}
    </Pagina>
  );
}
