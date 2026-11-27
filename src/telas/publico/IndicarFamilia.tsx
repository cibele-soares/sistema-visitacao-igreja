import { Check, Clock, HandHeart, Package, Question, UserPlus } from '@/componentes/icones';
import { useState } from 'react';
import { indicarFamilia } from '@/lib/pedidos-publicos';
import { BotaoEscolha } from '@/componentes/BotaoEscolha';
import { Campo, CampoTexto } from '@/componentes/Campo';
import { CampoTelefone } from '@/componentes/CampoTelefone';
import { ResumoConfirmacao } from '@/componentes/ResumoConfirmacao';
import { TelaSucesso } from '@/componentes/TelaSucesso';
import { PassoFluxo } from '@/fluxos/PassoFluxo';
import { useFluxoPassos } from '@/fluxos/useFluxoPassos';
import { telefoneValido } from '@/util/telefone';

const NECESSIDADES = [
  { rotulo: 'Alimento', icone: Package },
  { rotulo: 'Visita e oração', icone: HandHeart },
  { rotulo: 'Outro', icone: Question },
];

export const ERRO_NOME = 'Escreva o nome completo, com pelo menos 2 letras.';
export const ERRO_ENVIO = 'Não foi possível enviar. Confira a internet e tente de novo.';
export const ERRO_TELEFONE = 'Telefone incompleto. Digite o DDD e o número.';

export function IndicarFamilia() {
  const f = useFluxoPassos(5, { nome: '', telefone: '', endereco: '', necessidades: [] as string[], qual: '', detalhe: '', familiaSabe: null as boolean | null });
  const [enviado, setEnviado] = useState(false);
  const [erroEnvio, setErroEnvio] = useState('');

  if (enviado) {
    // "Indicar outra família" é botão, não link para /indicar: no mesmo endereço o React Router não remonta a tela e o sucesso ficaria.
    return (
      <TelaSucesso
        titulo="Recebemos a indicação"
        texto="Nossa equipe vai ligar para a família antes da visita."
        agora={`Vamos ligar para ${f.dados.telefone}.`}
        rotuloBotao="Voltar ao início"
        para="/"
        segundo={{ rotulo: 'Indicar outra família', icone: UserPlus, aoClicar: () => { f.reiniciar(); setEnviado(false); setErroEnvio(''); } }}
      />
    );
  }

  const alternar = (n: string) =>
    f.atualizar({ necessidades: f.dados.necessidades.includes(n) ? f.dados.necessidades.filter((x) => x !== n) : [...f.dados.necessidades, n] });

  const comum = { titulo: 'Indicar uma família', passo: f.passo, total: f.total, voltarPara: '/', aoVoltar: f.voltar };
  const necessidade = [
    ...f.dados.necessidades.map((n) => (n === 'Outro' && f.dados.qual.trim() ? `Outro: ${f.dados.qual.trim()}` : n)),
    f.dados.detalhe.trim(),
  ].filter(Boolean).join(', ');
  const familiaSabe = f.dados.familiaSabe === null ? '' : `. Família já sabe da indicação: ${f.dados.familiaSabe ? 'sim' : 'não'}`;

  switch (f.passo) {
    case 1:
      return (
        <PassoFluxo {...comum} pergunta="Qual o nome da pessoa ou da família?" aoContinuar={() => f.avancar((d) => (d.nome.trim().length >= 2 ? null : ERRO_NOME))}>
          <Campo id="nome" rotulo="Nome" autoComplete="off" maxLength={150} value={f.dados.nome} onChange={(e) => f.atualizar({ nome: e.target.value })} exemplo="Exemplo: Dona Maria da Silva" erro={f.erro} />
        </PassoFluxo>
      );
    case 2:
      return (
        <PassoFluxo {...comum} pergunta="Qual o telefone para falar com a família?" aoContinuar={() => f.avancar((d) => (telefoneValido(d.telefone) ? null : ERRO_TELEFONE))}>
          <CampoTelefone id="telefone" rotulo="Telefone" valor={f.dados.telefone} aoMudar={(v) => f.atualizar({ telefone: v })} erro={f.erro} />
        </PassoFluxo>
      );
    case 3:
      return (
        <PassoFluxo {...comum} pergunta="Onde a família mora?" aoContinuar={() => f.avancar((d) => (d.endereco.trim().length >= 3 ? null : 'Escreva a rua e o número.'))}>
          <Campo id="endereco" rotulo="Endereço" maxLength={500} value={f.dados.endereco} onChange={(e) => f.atualizar({ endereco: e.target.value })} exemplo="Rua, número, bairro e cidade" erro={f.erro} />
        </PassoFluxo>
      );
    case 4:
      return (
        <PassoFluxo {...comum} pergunta="O que essa família está precisando?" dica="Pode marcar mais de um" erro={f.erro} aoContinuar={() => f.avancar((d) => (d.necessidades.length || d.detalhe.trim() ? null : 'Escolha pelo menos uma opção ou escreva a situação.'))}>
          <div className="flex flex-col gap-3">
            {NECESSIDADES.map(({ rotulo, icone }) => (
              <BotaoEscolha key={rotulo} rotulo={rotulo} icone={icone} selecionado={f.dados.necessidades.includes(rotulo)} onClick={() => alternar(rotulo)} />
            ))}
          </div>
          {f.dados.necessidades.includes('Outro') && (
            <Campo id="qual" rotulo="Qual?" maxLength={100} value={f.dados.qual} onChange={(e) => f.atualizar({ qual: e.target.value })} />
          )}
          <CampoTexto id="detalhe" maxLength={2800} rotulo="Quer contar mais alguma coisa?" value={f.dados.detalhe} onChange={(e) => f.atualizar({ detalhe: e.target.value })} exemplo="Pode deixar em branco." />
        </PassoFluxo>
      );
    default:
      return (
        <PassoFluxo {...comum} pergunta="Confira antes de enviar">
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 text-titulo">A família sabe desta indicação?</legend>
            <BotaoEscolha rotulo="Sim" icone={Check} selecionado={f.dados.familiaSabe === true} onClick={() => f.atualizar({ familiaSabe: true })} />
            <BotaoEscolha rotulo="Ainda não" icone={Clock} selecionado={f.dados.familiaSabe === false} onClick={() => f.atualizar({ familiaSabe: false })} />
            <p role="status" aria-live="polite" className="text-corpo">{f.dados.familiaSabe === false ? 'Tudo bem. A equipe explica tudo quando ligar.' : ''}</p>
          </fieldset>
          <ResumoConfirmacao
            itens={[
              { rotulo: 'Nome', valor: f.dados.nome },
              { rotulo: 'Telefone', valor: f.dados.telefone },
              { rotulo: 'Endereço', valor: f.dados.endereco },
              { rotulo: 'Precisa de', valor: necessidade },
            ]}
            rotuloConfirmar="Enviar indicação"
            erro={erroEnvio}
            aoConfirmar={async () => {
              setErroEnvio('');
              try {
                await indicarFamilia({ nome: f.dados.nome.trim(), telefone: f.dados.telefone, endereco: f.dados.endereco.trim(), observacoes: `${familiaSabe ? necessidade.replace(/\.$/, "") : necessidade}${familiaSabe}` });
                setEnviado(true);
              } catch {
                setErroEnvio(ERRO_ENVIO);
              }
            }}
            aoVoltar={() => { setErroEnvio(''); f.voltar(); }}
          />
        </PassoFluxo>
      );
  }
}
