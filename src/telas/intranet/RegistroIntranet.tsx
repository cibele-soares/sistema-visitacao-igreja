import { Check, CheckCircle, Package, Prohibit, Warning, XCircle } from '@/componentes/icones';
import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Aviso } from '@/componentes/Aviso';
import { BotaoEscolha } from '@/componentes/BotaoEscolha';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { Campo, CampoTexto } from '@/componentes/Campo';
import { Pagina } from '@/componentes/Pagina';
import { useAreaResponsavel } from '@/dados/responsavel/AreaResponsavel';
import { ERRO_MUDOU, textoDoErro } from '@/dados/responsavel/erros';
import { pessoaDaVisita } from '@/dados/responsavel/regras';
import { quandoVisita, hojeISO } from '@/util/datas';
import { useEnvio } from '@/util/useEnvio';

const ERRO = 'text-corpo font-bold text-perigo';

// Registrar, marcar como não realizada ou editar um registro feito, tudo pela intranet.
export function RegistroIntranet() {
  const { id = '' } = useParams();
  const { estado, acoes, recarregar } = useAreaResponsavel();
  const navigate = useNavigate();
  const { enviar, enviando, erro, limparErro } = useEnvio();
  const visita = estado.visitas.find((v) => v.id === id);
  // O status do começo vale a tela toda: depois de salvar a lista recarrega, mas a tela não pode piscar outra coisa.
  const [inicial] = useState(visita?.status);
  const editando = inicial === 'feita';
  const [d, setD] = useState({
    aconteceu: editando ? true : (null as boolean | null),
    // Registro feito sem data fica com o campo vazio: não troca a data do histórico por hoje em silêncio.
    data: editando ? (visita?.registro?.data ?? '') : hojeISO(),
    relato: visita?.registro?.relato ?? '',
    cestaEntregue: visita?.registro?.cestaEntregue ?? (null as boolean | null),
    oracao: visita?.registro?.pedidoOracao ?? '',
    motivo: '',
  });
  const [erros, setErros] = useState<Record<string, string>>({});
  const atualizar = (parcial: Partial<typeof d>) => setD((atual) => ({ ...atual, ...parcial }));

  if (!visita || inicial === 'nao_feita') {
    return (
      <Pagina titulo="Registro da visita" voltarPara="/app/registros">
        <Aviso tipo="info" icone={Warning}>{visita ? 'Essa visita foi registrada como não realizada. Para refazer, use “Desfazer registro” na lista de registros.' : 'Essa visita não foi encontrada.'}</Aviso>
      </Pagina>
    );
  }

  const nome = pessoaDaVisita(estado, visita).nome;

  const salvar = (e: FormEvent) => {
    e.preventDefault();
    const novos: Record<string, string> = {};
    if (d.aconteceu === null) novos.aconteceu = 'Diga se a visita aconteceu.';
    if (d.aconteceu === true) {
      if (!d.data) novos.data = 'Escolha o dia da visita.';
      if (!d.relato.trim()) novos.relato = 'Conte como foi a visita.';
      if (!editando && d.cestaEntregue === null) novos.cesta = 'Diga se a cesta foi entregue.';
    }
    if (d.aconteceu === false && !d.motivo.trim()) novos.motivo = 'Escreva o motivo.';
    setErros(novos);
    if (Object.keys(novos).length) return;

    let mudou = false;
    void enviar(async () => {
      try {
        if (d.aconteceu) {
          const registro = { data: d.data, relato: d.relato.trim(), pedidoOracao: d.oracao.trim() };
          if (editando) await acoes.editarRegistro(visita.id, registro);
          else await acoes.registrarVisita(visita.id, { ...registro, cestaEntregue: d.cestaEntregue === true });
        } else {
          await acoes.marcarNaoRealizada(visita.id, d.motivo.trim());
        }
      } catch (e) {
        mudou = textoDoErro(e) === ERRO_MUDOU;
        throw e;
      }
    }).then((ok) => {
      if (ok) navigate('/app/registros', { state: { mensagem: `Registro de ${nome} salvo.` } });
      // Outra pessoa mexeu na visita: a tela não tem mais o que salvar, volta para a lista já atualizada.
      else if (mudou) {
        recarregar().catch(() => {});
        // Texto curto de propósito: diferente de ERRO_MUDOU, que promete a atualização da lista e aqui a lista já abre atualizada.
        navigate('/app/registros', { state: { mensagem: 'Essa visita mudou enquanto você mexia.' } });
      }
    });
  };

  return (
    <Pagina titulo={editando ? 'Editar registro' : 'Registrar visita'} voltarPara="/app/registros">
      <form onSubmit={salvar} noValidate className="flex flex-col gap-5">
        <div>
          <h2 className="text-secao">{nome}</h2>
          <p className="text-corpo text-secundario">{visita.data ? `Marcada para ${quandoVisita(visita.data, visita.hora)}` : quandoVisita(visita.data, visita.hora)}</p>
        </div>

        {!editando && (
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 text-titulo">A visita aconteceu?</legend>
            <BotaoEscolha rotulo="A visita aconteceu" icone={CheckCircle} selecionado={d.aconteceu === true} onClick={() => { limparErro(); atualizar({ aconteceu: true }); }} />
            <BotaoEscolha rotulo="A visita não aconteceu" icone={XCircle} selecionado={d.aconteceu === false} onClick={() => { limparErro(); atualizar({ aconteceu: false }); }} />
            {erros.aconteceu && <p role="alert" className={ERRO}>{erros.aconteceu}</p>}
          </fieldset>
        )}

        {d.aconteceu === true && (
          <>
            <Campo id="reg-data" rotulo="Dia da visita" type="date" max={hojeISO()} value={d.data} onChange={(e) => atualizar({ data: e.target.value })} erro={erros.data} />
            <CampoTexto id="reg-relato" rotulo="Como foi" value={d.relato} onChange={(e) => atualizar({ relato: e.target.value })} erro={erros.relato} />
            {editando ? (
              <div>
                <p className="text-titulo">Cesta entregue: {d.cestaEntregue ? 'Sim' : 'Não'}</p>
                <p className="text-corpo text-secundario">Para mudar a cesta, use Desfazer registro na lista.</p>
              </div>
            ) : (
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-2 text-titulo">A cesta foi entregue?</legend>
                <BotaoEscolha rotulo="Cesta entregue" icone={Package} selecionado={d.cestaEntregue === true} onClick={() => atualizar({ cestaEntregue: true })} />
                <BotaoEscolha rotulo="Cesta não entregue" icone={Prohibit} selecionado={d.cestaEntregue === false} onClick={() => atualizar({ cestaEntregue: false })} />
                {erros.cesta && <p role="alert" className={ERRO}>{erros.cesta}</p>}
              </fieldset>
            )}
            <CampoTexto id="reg-oracao" rotulo="Pedido de oração" exemplo="Pode deixar em branco." value={d.oracao} onChange={(e) => atualizar({ oracao: e.target.value })} />
          </>
        )}

        {d.aconteceu === false && (
          <CampoTexto id="reg-motivo" rotulo="Motivo" exemplo="Ex: ninguém em casa" value={d.motivo} onChange={(e) => atualizar({ motivo: e.target.value })} erro={erros.motivo} />
        )}

        {erro && <Aviso tipo="perigo" icone={Warning}><p role="alert">{erro}</p></Aviso>}
        <BotaoPrincipal type="submit" icone={Check} disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar registro'}</BotaoPrincipal>
      </form>
    </Pagina>
  );
}
