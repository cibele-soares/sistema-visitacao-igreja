import { Car, Church, Heart, PersonSimpleWalk, Question } from '@/componentes/icones';
import { useState } from 'react';
import { BotaoEscolha } from '@/componentes/BotaoEscolha';
import { Campo } from '@/componentes/Campo';
import { CampoTelefone } from '@/componentes/CampoTelefone';
import { ResumoConfirmacao } from '@/componentes/ResumoConfirmacao';
import { TelaSucesso } from '@/componentes/TelaSucesso';
import { CASAS_ORACAO } from '@/lib/casas-oracao';
import { solicitarVoluntariado } from '@/lib/pedidos-publicos';
import { PassoFluxo } from '@/fluxos/PassoFluxo';
import { useFluxoPassos } from '@/fluxos/useFluxoPassos';
import { telefoneValido } from '@/util/telefone';
import { ERRO_ENVIO, ERRO_NOME, ERRO_TELEFONE } from './IndicarFamilia';

export const DIAS = ['Sábado', 'Domingo', 'Durante a semana'];
export const AINDA_NAO_SEI = 'Ainda não sei';

export function QueroSerVoluntario() {
  const f = useFluxoPassos(7, { nome: '', telefone: '', idade: '', casaOracao: '', dias: [] as string[], carro: null as boolean | null });
  const [enviado, setEnviado] = useState(false);
  const [erroEnvio, setErroEnvio] = useState('');

  if (enviado) {
    return (
      <TelaSucesso
        titulo="Pedido enviado"
        texto="Nossa equipe vai ligar para você e combinar o seu grupo."
        agora="Um responsável liga para você em até uma semana."
        rotuloBotao="Voltar ao início"
        para="/"
        segundo={{ rotulo: 'Doar por PIX', icone: Heart, para: '/doar' }}
      />
    );
  }

  const alternarDia = (dia: string) => f.atualizar({ dias: f.dados.dias.includes(dia) ? f.dados.dias.filter((d) => d !== dia) : [...f.dados.dias, dia] });
  const comum = { titulo: 'Quero ser voluntário', passo: f.passo, total: f.total, voltarPara: '/', aoVoltar: f.voltar };

  switch (f.passo) {
    case 1:
      return (
        <PassoFluxo {...comum} pergunta="Como você se chama?" aoContinuar={() => f.avancar((d) => (d.nome.trim().length >= 2 ? null : ERRO_NOME))}>
          <Campo id="nome" rotulo="Seu nome" autoComplete="name" maxLength={150} value={f.dados.nome} onChange={(e) => f.atualizar({ nome: e.target.value })} erro={f.erro} />
        </PassoFluxo>
      );
    case 2:
      return (
        <PassoFluxo {...comum} pergunta="Qual o seu telefone?" aoContinuar={() => f.avancar((d) => (telefoneValido(d.telefone) ? null : ERRO_TELEFONE))}>
          <CampoTelefone id="telefone" rotulo="Telefone" valor={f.dados.telefone} aoMudar={(v) => f.atualizar({ telefone: v })} erro={f.erro} />
        </PassoFluxo>
      );
    case 3:
      return (
        <PassoFluxo {...comum} pergunta="Quantos anos você tem?" aoContinuar={() => f.avancar((d) => { const n = Number(d.idade); return d.idade && Number.isInteger(n) && n >= 14 && n <= 110 ? null : 'Digite uma idade entre 14 e 110.'; })}>
          {/* Texto com teclado numérico: type="number" põe setinhas que mudam a idade sem querer. */}
          <Campo id="idade" rotulo="Idade" inputMode="numeric" autoComplete="off" maxLength={3} value={f.dados.idade} onChange={(e) => f.atualizar({ idade: e.target.value.replace(/\D/g, '') })} exemplo="Só o número. Exemplo: 42" erro={f.erro} />
        </PassoFluxo>
      );
    case 4:
      return (
        <PassoFluxo {...comum} pergunta="Qual a sua casa de oração?" dica="Escolha uma" erro={f.erro} aoContinuar={() => f.avancar((d) => (d.casaOracao ? null : 'Escolha a sua casa de oração.'))}>
          {CASAS_ORACAO.map(({ cidade, casas }) => (
            <section key={cidade} className="flex flex-col gap-3">
              <h3 className="text-titulo text-secundario">{cidade}</h3>
              {casas.map((casa) => (
                <BotaoEscolha key={casa} rotulo={casa} icone={Church} selecionado={f.dados.casaOracao === casa} onClick={() => f.atualizar({ casaOracao: casa })} />
              ))}
            </section>
          ))}
          <BotaoEscolha rotulo={AINDA_NAO_SEI} descricao="A equipe ajuda você a escolher." icone={Question} selecionado={f.dados.casaOracao === AINDA_NAO_SEI} onClick={() => f.atualizar({ casaOracao: AINDA_NAO_SEI })} />
        </PassoFluxo>
      );
    case 5:
      return (
        <PassoFluxo {...comum} pergunta="Quando você pode ajudar?" dica="Pode marcar mais de um" erro={f.erro} aoContinuar={() => f.avancar((d) => (d.dias.length === 0 ? 'Escolha pelo menos um dia.' : null))}>
          <div className="flex flex-col gap-3">
            {DIAS.map((dia) => (
              <BotaoEscolha key={dia} rotulo={dia} selecionado={f.dados.dias.includes(dia)} onClick={() => alternarDia(dia)} />
            ))}
          </div>
        </PassoFluxo>
      );
    case 6:
      return (
        <PassoFluxo {...comum} pergunta="Você tem carro?" dica="Escolha uma" erro={f.erro} aoContinuar={() => f.avancar((d) => (d.carro === null ? 'Responda se você tem carro.' : null))}>
          <div className="flex flex-col gap-3">
            <BotaoEscolha rotulo="Sim, tenho carro" icone={Car} selecionado={f.dados.carro === true} onClick={() => f.atualizar({ carro: true })} />
            <BotaoEscolha rotulo="Não tenho carro" icone={PersonSimpleWalk} selecionado={f.dados.carro === false} onClick={() => f.atualizar({ carro: false })} />
          </div>
        </PassoFluxo>
      );
    default:
      return (
        <PassoFluxo {...comum} pergunta="Confira antes de enviar">
          <ResumoConfirmacao
            itens={[
              { rotulo: 'Nome', valor: f.dados.nome },
              { rotulo: 'Telefone', valor: f.dados.telefone },
              { rotulo: 'Idade', valor: f.dados.idade },
              { rotulo: 'Casa de oração', valor: f.dados.casaOracao },
              { rotulo: 'Pode ajudar', valor: f.dados.dias.join(', ') },
              { rotulo: 'Tem carro', valor: f.dados.carro ? 'Sim' : 'Não' },
            ]}
            rotuloConfirmar="Enviar pedido"
            erro={erroEnvio}
            aoConfirmar={async () => {
              setErroEnvio('');
              try {
                await solicitarVoluntariado({ nome: f.dados.nome.trim(), telefone: f.dados.telefone, idade: Number(f.dados.idade), casaOracao: f.dados.casaOracao, disponibilidade: f.dados.dias.join(', '), possuiCarro: f.dados.carro === true });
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
