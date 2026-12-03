import { Pagina } from '@/componentes/Pagina';
import { useAreaVoluntario } from '@/dados/voluntario/AreaVoluntario';
import { SairDoSite } from './SairDoSite';

export function PerfilVoluntario() {
  const { area: { voluntario } } = useAreaVoluntario();
  const linhas: [string, string][] = [
    ['Nome', voluntario.nome],
    ['Telefone', voluntario.telefone],
    ['Casa de oração', voluntario.casaOracao],
    ['Código de entrada', voluntario.codigo],
  ];
  return (
    <Pagina titulo="Meu perfil">
      <dl className="flex flex-col gap-3 rounded-cartao border-2 border-borda bg-cartao p-4">
        {linhas.map(([rotulo, valor]) => (
          <div key={rotulo}>
            <dt className="text-apoio font-bold text-secundario">{rotulo}</dt>
            <dd className="text-corpo">{valor}</dd>
          </div>
        ))}
      </dl>
      <p className="text-corpo text-secundario">Para mudar algum dado, fale com o responsável do seu grupo.</p>
      <SairDoSite />
    </Pagina>
  );
}
