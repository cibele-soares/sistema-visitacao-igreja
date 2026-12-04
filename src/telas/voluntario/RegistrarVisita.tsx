import { CalendarBlank, CheckCircle, Compass, FastForward, House, Package, Prohibit, Question, Warning, XCircle } from '@/componentes/icones';
import { useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Aviso } from '@/componentes/Aviso';
import { Portas } from '@/componentes/Portas';
import { BotaoEscolha } from '@/componentes/BotaoEscolha';
import { CampoTexto } from '@/componentes/Campo';
import { Pagina } from '@/componentes/Pagina';
import { ResumoConfirmacao } from '@/componentes/ResumoConfirmacao';
import { TelaSucesso } from '@/componentes/TelaSucesso';
import { pessoaDaVisita, useAreaVoluntario } from '@/dados/voluntario/AreaVoluntario';
import { PassoFluxo } from '@/fluxos/PassoFluxo';
import { useFluxoPassos } from '@/fluxos/useFluxoPassos';

const ATALHOS_RELATO = ['Família bem', 'Precisa de mais ajuda', 'Pediu nova visita'];
const MOTIVOS = [
  { rotulo: 'Ninguém em casa', icone: House },
  { rotulo: 'Endereço não encontrado', icone: Compass },
  { rotulo: 'Família pediu outro dia', icone: FastForward },
  { rotulo: 'Outro motivo', icone: Question },
];

export function RegistrarVisita() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { area, acoes } = useAreaVoluntario();
  const [erroEnvio, setErroEnvio] = useState('');
  // A área só traz as visitas do grupo do voluntário.
  const visita = area.visitas.find((v) => v.id === id);
  // "Não consegui visitar" (no detalhe) já entra no caminho de não realizada, no passo do motivo.
  const naoConsegui = params.get('nao') === '1';
  const f = useFluxoPassos(
    5,
    { aconteceu: (naoConsegui ? false : null) as boolean | null, cestaEntregue: null as boolean | null, relato: '', oracao: '', motivo: '', detalheMotivo: '' },
    naoConsegui ? 2 : 1,
  );
  const total = f.dados.aconteceu === false ? 3 : 5;

  if (!visita || visita.status !== 'falta') {
    return (
      <Pagina titulo="Registrar visita" voltarPara="/app/visitas">
        <Aviso tipo="info" icone={Warning}>{visita ? 'Essa visita já foi registrada.' : 'Essa visita não foi encontrada.'}</Aviso>
      </Pagina>
    );
  }

  const pessoa = pessoaDaVisita(area, visita);
  // No passo 1 ainda não se sabe se o caminho tem 3 ou 5 passos: só "Passo 1", para o total não mudar no meio.
  const comum = { titulo: 'Registrar visita', passo: f.passo, total: f.passo === 1 ? undefined : total, voltarPara: `/app/visitas/${visita.id}`, aoVoltar: f.voltar };
  const adicionarAtalho = (texto: string) => f.atualizar({ relato: f.dados.relato.trim() ? `${f.dados.relato.trim()} ${texto}.` : `${texto}.` });
  const motivoCompleto = [f.dados.motivo, f.dados.detalheMotivo.trim()].filter(Boolean).join(': ');

  const confirmar = async () => {
    setErroEnvio('');
    try {
      if (f.dados.aconteceu) {
        await acoes.registrarVisita(visita.id, { cestaEntregue: f.dados.cestaEntregue === true, relato: f.dados.relato.trim(), pedidoOracao: f.dados.oracao.trim() });
      } else {
        await acoes.marcarNaoRealizada(visita.id, motivoCompleto);
      }
    } catch (e) {
      setErroEnvio(
        e instanceof Error && e.message.includes('Estoque insuficiente')
          ? 'Falta alimento no estoque para esta cesta. Avise o responsável.'
          : 'Não foi possível salvar. Confira a internet e tente de novo.',
      );
      return;
    }
    // replace: o Voltar do celular volta ao detalhe, não ao formulário que já foi enviado.
    navigate(`/app/visitas/${visita.id}/registrada`, { replace: true });
  };

  if (f.passo === 1) {
    return (
      <PassoFluxo {...comum} pergunta="A visita aconteceu?" erro={f.erro} aoContinuar={() => f.avancar((d) => (d.aconteceu === null ? 'Escolha uma das opções.' : null))}>
        <p className="text-corpo text-secundario">{pessoa.nome}</p>
        <BotaoEscolha rotulo="Sim, visitei" icone={CheckCircle} selecionado={f.dados.aconteceu === true} onClick={() => f.atualizar({ aconteceu: true })} />
        <BotaoEscolha rotulo="Não consegui visitar" icone={XCircle} selecionado={f.dados.aconteceu === false} onClick={() => f.atualizar({ aconteceu: false })} />
      </PassoFluxo>
    );
  }

  if (f.dados.aconteceu === false) {
    if (f.passo === 2) {
      return (
        <PassoFluxo {...comum} pergunta="O que aconteceu?" erro={f.erro} aoContinuar={() => f.avancar((d) => (d.motivo ? null : 'Escolha o motivo.'))}>
          {MOTIVOS.map(({ rotulo, icone }) => (
            <BotaoEscolha key={rotulo} rotulo={rotulo} icone={icone} selecionado={f.dados.motivo === rotulo} onClick={() => f.atualizar({ motivo: rotulo })} />
          ))}
          {f.dados.motivo === 'Outro motivo' && (
            <CampoTexto id="detalhe" rotulo="Conte o que houve" value={f.dados.detalheMotivo} onChange={(e) => f.atualizar({ detalheMotivo: e.target.value })} />
          )}
        </PassoFluxo>
      );
    }
    return (
      <PassoFluxo {...comum} pergunta="Confira antes de salvar">
        <ResumoConfirmacao
          itens={[{ rotulo: 'Família', valor: pessoa.nome }, { rotulo: 'Visita', valor: 'Não aconteceu' }, { rotulo: 'Motivo', valor: motivoCompleto }]}
          rotuloConfirmar="Confirmar registro"
          rotuloEnviando="Salvando…"
          aoConfirmar={confirmar}
          aoVoltar={f.voltar}
          erro={erroEnvio}
        />
      </PassoFluxo>
    );
  }

  switch (f.passo) {
    case 2:
      return (
        <PassoFluxo {...comum} pergunta="A cesta foi entregue?" erro={f.erro} aoContinuar={() => f.avancar((d) => (d.cestaEntregue === null ? 'Responda sim ou não.' : null))}>
          <BotaoEscolha rotulo="Sim, entreguei a cesta" icone={Package} selecionado={f.dados.cestaEntregue === true} onClick={() => f.atualizar({ cestaEntregue: true })} />
          <BotaoEscolha rotulo="Não entreguei" icone={Prohibit} selecionado={f.dados.cestaEntregue === false} onClick={() => f.atualizar({ cestaEntregue: false })} />
        </PassoFluxo>
      );
    case 3:
      return (
        <PassoFluxo {...comum} pergunta="Como foi a visita?" aoContinuar={() => f.avancar((d) => (d.relato.trim() ? null : 'Conte em poucas palavras como foi a visita.'))}>
          <div className="flex flex-wrap gap-2">
            {ATALHOS_RELATO.map((texto) => (
              <button key={texto} type="button" onClick={() => adicionarAtalho(texto)} className="min-h-toque rounded-botao border-2 border-primaria bg-cartao px-4 text-corpo font-bold text-primaria">
                {texto}
              </button>
            ))}
          </div>
          <CampoTexto id="relato" rotulo="Relato" value={f.dados.relato} onChange={(e) => f.atualizar({ relato: e.target.value })} exemplo="Toque nas frases acima ou escreva." erro={f.erro} />
        </PassoFluxo>
      );
    case 4:
      return (
        // Um botão só: o rótulo diz se vai com pedido ou sem.
        <PassoFluxo {...comum} pergunta="Algum pedido de oração?" rotuloContinuar={f.dados.oracao.trim() ? 'Continuar' : 'Continuar sem pedido'} aoContinuar={() => f.avancar()}>
          <CampoTexto id="oracao" rotulo="Pedido de oração" value={f.dados.oracao} onChange={(e) => f.atualizar({ oracao: e.target.value })} exemplo="Pode deixar em branco." />
        </PassoFluxo>
      );
    default:
      return (
        <PassoFluxo {...comum} pergunta="Confira antes de salvar">
          <ResumoConfirmacao
            itens={[
              { rotulo: 'Família', valor: pessoa.nome },
              { rotulo: 'Cesta entregue', valor: f.dados.cestaEntregue ? 'Sim' : 'Não' },
              { rotulo: 'Como foi', valor: f.dados.relato.trim() },
              { rotulo: 'Pedido de oração', valor: f.dados.oracao.trim() },
            ]}
            rotuloConfirmar="Confirmar registro"
            rotuloEnviando="Salvando…"
            aoConfirmar={confirmar}
            aoVoltar={f.voltar}
            erro={erroEnvio}
          />
        </PassoFluxo>
      );
  }
}

// Tela própria (com endereço) para o formulário poder ser trocado por ela com replace.
export function VisitaRegistrada() {
  const { id = '' } = useParams();
  const { area } = useAreaVoluntario();
  const visita = area.visitas.find((v) => v.id === id);

  if (!visita || visita.status === 'falta') return <Navigate to="/app/visitas" replace />;
  if (visita.status === 'nao_feita') {
    return <TelaSucesso titulo="Visita registrada" texto="O líder do grupo vai combinar uma nova data." rotuloBotao="Ver minhas visitas" icone={CalendarBlank} para="/app/visitas?mostrar=nao-feitas" />;
  }
  const feitas = area.visitas.filter((v) => v.status === 'feita').length;
  return (
    <TelaSucesso
      titulo="Visita registrada"
      texto="Obrigado por cuidar dessa família."
      rotuloBotao="Ver minhas visitas"
      icone={CalendarBlank}
      para="/app/visitas?mostrar=feitas"
      ilustracao={<div className="w-full rounded-cartao bg-primaria p-4"><Portas abertas={feitas} className="w-full" /></div>}
    />
  );
}
