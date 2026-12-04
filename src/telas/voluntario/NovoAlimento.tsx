import { Church, Package } from '@/componentes/icones';
import { useState } from 'react';
import { BotaoEscolha } from '@/componentes/BotaoEscolha';
import { Campo } from '@/componentes/Campo';
import { Contador } from '@/componentes/Contador';
import { ResumoConfirmacao } from '@/componentes/ResumoConfirmacao';
import { TelaSucesso } from '@/componentes/TelaSucesso';
import { useAreaVoluntario } from '@/dados/voluntario/AreaVoluntario';
import { PassoFluxo } from '@/fluxos/PassoFluxo';
import { useFluxoPassos } from '@/fluxos/useFluxoPassos';
import { CASAS_ORACAO } from '@/lib/casas-oracao';

const ATALHOS = ['Arroz', 'Feijão', 'Óleo', 'Açúcar', 'Leite', 'Macarrão', 'Outro'];
export const UNIDADES = ['kg', 'pacote', 'unidade', 'litro'];

const BASE = '/app/alimentos';

export function NovoAlimento() {
  const { acoes } = useAreaVoluntario();
  const [enviado, setEnviado] = useState(false);
  const [erroEnvio, setErroEnvio] = useState('');
  const f = useFluxoPassos(5, { atalho: '', outro: '', quantidade: 1, unidade: '', casaOracao: '' });
  const nome = f.dados.atalho === 'Outro' ? f.dados.outro.trim() : f.dados.atalho;

  if (enviado) {
    return <TelaSucesso titulo="Alimento salvo" texto="Ele já aparece na lista de alimentos." rotuloBotao="Ver alimentos" para={BASE} />;
  }

  const comum = { titulo: 'Adicionar alimento', passo: f.passo, total: f.total, voltarPara: BASE, aoVoltar: f.voltar };

  const confirmar = async () => {
    setErroEnvio('');
    try {
      await acoes.adicionarAlimento({ nome, quantidade: f.dados.quantidade, unidade: f.dados.unidade, casaOracao: f.dados.casaOracao });
    } catch {
      setErroEnvio('Não foi possível salvar. Confira a internet e tente de novo.');
      return;
    }
    setEnviado(true);
  };

  switch (f.passo) {
    case 1:
      return (
        <PassoFluxo {...comum} pergunta="Qual alimento?" erro={f.dados.atalho !== 'Outro' ? f.erro : undefined} aoContinuar={() => f.avancar((d) => (d.atalho === '' ? 'Escolha um alimento.' : d.atalho === 'Outro' && !d.outro.trim() ? 'Escreva o nome do alimento.' : null))}>
          <div className="grid grid-cols-2 gap-3">
            {ATALHOS.map((a) => (
              <BotaoEscolha key={a} rotulo={a} icone={Package} selecionado={f.dados.atalho === a} onClick={() => f.atualizar({ atalho: a })} />
            ))}
          </div>
          {f.dados.atalho === 'Outro' && (
            <Campo id="outro" rotulo="Nome do alimento" value={f.dados.outro} onChange={(e) => f.atualizar({ outro: e.target.value })} erro={f.erro} />
          )}
        </PassoFluxo>
      );
    case 2:
      return (
        <PassoFluxo {...comum} pergunta={`Quanto de ${nome}?`} aoContinuar={() => f.avancar()}>
          <Contador id="quantidade" rotulo="Quantidade" valor={f.dados.quantidade} aoMudar={(v) => f.atualizar({ quantidade: v })} />
        </PassoFluxo>
      );
    case 3:
      return (
        <PassoFluxo {...comum} pergunta="Em que medida?" erro={f.erro} aoContinuar={() => f.avancar((d) => (d.unidade ? null : 'Escolha a medida.'))}>
          <div className="grid grid-cols-2 gap-3">
            {UNIDADES.map((u) => (
              <BotaoEscolha key={u} rotulo={u} selecionado={f.dados.unidade === u} onClick={() => f.atualizar({ unidade: u })} />
            ))}
          </div>
        </PassoFluxo>
      );
    case 4:
      return (
        <PassoFluxo {...comum} pergunta="Em qual casa de oração ele fica?" erro={f.erro} aoContinuar={() => f.avancar((d) => (d.casaOracao ? null : 'Escolha a casa de oração.'))}>
          {CASAS_ORACAO.map(({ cidade, casas }) => (
            <section key={cidade} className="flex flex-col gap-3">
              <h3 className="text-titulo text-secundario">{cidade}</h3>
              {casas.map((casa) => (
                <BotaoEscolha key={casa} rotulo={casa} icone={Church} selecionado={f.dados.casaOracao === casa} onClick={() => f.atualizar({ casaOracao: casa })} />
              ))}
            </section>
          ))}
        </PassoFluxo>
      );
    default:
      return (
        <PassoFluxo {...comum} pergunta="Confira antes de salvar">
          <ResumoConfirmacao
            itens={[
              { rotulo: 'Alimento', valor: nome },
              { rotulo: 'Quantidade', valor: `${f.dados.quantidade} ${f.dados.unidade}` },
              { rotulo: 'Casa de oração', valor: f.dados.casaOracao },
            ]}
            rotuloConfirmar="Salvar alimento"
            rotuloEnviando="Salvando…"
            aoConfirmar={confirmar}
            aoVoltar={f.voltar}
            erro={erroEnvio}
          />
        </PassoFluxo>
      );
  }
}
