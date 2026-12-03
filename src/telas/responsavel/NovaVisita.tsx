import { CalendarBlank, House, Package, Users } from '@/componentes/icones';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BotaoEscolha } from '@/componentes/BotaoEscolha';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { Campo } from '@/componentes/Campo';
import { Pagina } from '@/componentes/Pagina';
import { ResumoConfirmacao } from '@/componentes/ResumoConfirmacao';
import { TelaSucesso } from '@/componentes/TelaSucesso';
import { useAreaResponsavel } from '@/dados/responsavel/AreaResponsavel';
import { PassoFluxo } from '@/fluxos/PassoFluxo';
import { useFluxoPassos } from '@/fluxos/useFluxoPassos';
import { dataRelativaISO, formatarDataLonga } from '@/util/datas';
import { useEnvio } from '@/util/useEnvio';

export function NovaVisita() {
  const { estado, acoes } = useAreaResponsavel();
  const [params] = useSearchParams();
  const [visitaId, setVisitaId] = useState('');
  const { enviar, erro, limparErro } = useEnvio();
  // Quem já tem visita marcada não entra de novo; quem só teve visita feita (ou nenhuma) pode ser marcado.
  const ocupadas = new Set(estado.visitas.filter((v) => v.status === 'falta').map((v) => v.pessoaId));
  const livres = estado.pessoas.filter((p) => !ocupadas.has(p.id));
  // Vindo de "Marcar visita para ela" (Pedidos): a família já vem escolhida e o fluxo abre no passo do grupo.
  const familia = livres.find((p) => p.id === params.get('familia'))?.id ?? '';
  const f = useFluxoPassos(4, { pessoaId: familia, grupoId: '', data: dataRelativaISO(7), hora: '10:00' }, familia ? 2 : 1);
  const pessoa = estado.pessoas.find((p) => p.id === f.dados.pessoaId);
  const grupo = estado.grupos.find((g) => g.id === f.dados.grupoId);

  if (visitaId) {
    return (
      <TelaSucesso
        titulo="Visita marcada"
        texto="O grupo já pode ver a visita na lista."
        rotuloBotao="Montar a cesta"
        icone={Package}
        para={`/app/cestas?visita=${visitaId}`}
        segundo={{ rotulo: 'Ver visitas', icone: CalendarBlank, para: '/app/visitas' }}
      />
    );
  }

  if (livres.length === 0 && f.passo === 1) {
    return (
      <Pagina titulo="Marcar visita" voltarPara="/app/visitas">
        <p className="text-corpo">Todas as famílias já têm visita marcada.</p>
        <BotaoPrincipal icone={House} para="/app/familias">Ver famílias</BotaoPrincipal>
      </Pagina>
    );
  }

  const voltar = () => { limparErro(); f.voltar(); };
  const comum = { titulo: 'Marcar visita', passo: f.passo, total: f.total, voltarPara: '/app/visitas', aoVoltar: voltar };

  switch (f.passo) {
    case 1:
      return (
        <PassoFluxo {...comum} pergunta="Qual família vai receber a visita?" erro={f.erro} aoContinuar={() => f.avancar((d) => (d.pessoaId ? null : 'Escolha uma família.'))}>
          {livres.map((p) => (
            <BotaoEscolha key={p.id} rotulo={p.nome} descricao={p.endereco} icone={House} selecionado={f.dados.pessoaId === p.id} onClick={() => f.atualizar({ pessoaId: p.id })} />
          ))}
        </PassoFluxo>
      );
    case 2:
      return (
        <PassoFluxo {...comum} pergunta="Qual grupo vai visitar?" erro={f.erro} aoContinuar={() => f.avancar((d) => (d.grupoId ? null : 'Escolha um grupo.'))}>
          {estado.grupos.map((g) => (
            <BotaoEscolha key={g.id} rotulo={g.nome} descricao={`${g.voluntarioIds.length} pessoas`} icone={Users} selecionado={f.dados.grupoId === g.id} onClick={() => f.atualizar({ grupoId: g.id })} />
          ))}
        </PassoFluxo>
      );
    case 3:
      return (
        <PassoFluxo {...comum} pergunta="Que dia e hora?" aoContinuar={() => f.avancar((d) => (/^\d{4}-\d{2}-\d{2}$/.test(d.data) && /^\d{2}:\d{2}$/.test(d.hora) ? null : 'Preencha o dia e a hora.'))}>
          <Campo id="data" rotulo="Dia" type="date" value={f.dados.data} onChange={(e) => f.atualizar({ data: e.target.value })} erro={f.erro} />
          <Campo id="hora" rotulo="Hora" type="time" value={f.dados.hora} onChange={(e) => f.atualizar({ hora: e.target.value })} />
        </PassoFluxo>
      );
    default:
      return (
        <PassoFluxo {...comum} pergunta="Confira antes de marcar">
          <ResumoConfirmacao
            itens={[
              { rotulo: 'Família', valor: pessoa?.nome ?? '' },
              { rotulo: 'Grupo', valor: grupo?.nome ?? '' },
              { rotulo: 'Quando', valor: `${formatarDataLonga(f.dados.data)} às ${f.dados.hora}` },
            ]}
            rotuloConfirmar="Marcar visita"
            erro={erro}
            aoConfirmar={async () => { await enviar(async () => { setVisitaId(await acoes.marcarVisita(f.dados)); }); }}
            aoVoltar={voltar}
          />
        </PassoFluxo>
      );
  }
}
