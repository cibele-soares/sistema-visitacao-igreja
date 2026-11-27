import { PaperPlaneTilt, Warning } from '@/componentes/icones';
import { useState } from 'react';
import { Aviso } from '@/componentes/Aviso';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { Campo, CampoTexto } from '@/componentes/Campo';
import { ListaPerguntas } from '@/componentes/ListaPerguntas';
import { CampoTelefone } from '@/componentes/CampoTelefone';
import { Pagina } from '@/componentes/Pagina';
import { TelaSucesso } from '@/componentes/TelaSucesso';
import { enviarDuvida } from '@/lib/pedidos-publicos';
import { PERGUNTAS } from '@/telas/publico/perguntas';
import { telefoneValido } from '@/util/telefone';
import { ERRO_ENVIO, ERRO_NOME, ERRO_TELEFONE } from './IndicarFamilia';

export function Duvidas() {
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erros, setErros] = useState<{ nome?: string; telefone?: string; mensagem?: string; envio?: string }>({});
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);

  if (enviado) {
    return <TelaSucesso titulo="Pergunta enviada" texto="Sua pergunta chegou para a equipe." agora={`Vamos responder pelo telefone ${telefone}.`} rotuloBotao="Voltar ao início" para="/" />;
  }

  const enviar = async () => {
    if (enviando) return;
    const novosErros = {
      nome: nome.trim().length >= 2 ? undefined : ERRO_NOME,
      telefone: telefoneValido(telefone) ? undefined : ERRO_TELEFONE,
      mensagem: mensagem.trim().length >= 3 ? undefined : 'Escreva a sua pergunta, com pelo menos 3 letras.',
    };
    setErros(novosErros);
    if (novosErros.nome || novosErros.telefone || novosErros.mensagem) return;
    setEnviando(true);
    try {
      await enviarDuvida({ nome: nome.trim(), telefone, mensagem: mensagem.trim() });
      setEnviado(true);
    } catch {
      setErros({ envio: ERRO_ENVIO });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Pagina titulo="Dúvidas" voltarPara="/">
      <section className="flex flex-col gap-3">
        <h2 className="text-secao">Perguntas frequentes</h2>
        <ListaPerguntas perguntas={PERGUNTAS} />
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="text-secao">Mandar minha pergunta</h2>
        <Campo id="nome" rotulo="Seu nome" maxLength={150} value={nome} onChange={(e) => { setNome(e.target.value); setErros((er) => ({ ...er, nome: undefined })); }} erro={erros.nome} />
        <CampoTelefone id="telefone" rotulo="Telefone" valor={telefone} aoMudar={(v) => { setTelefone(v); setErros((e) => ({ ...e, telefone: undefined })); }} erro={erros.telefone} />
        <CampoTexto id="mensagem" maxLength={3000} rotulo="Sua pergunta" value={mensagem} onChange={(e) => { setMensagem(e.target.value); setErros((er) => ({ ...er, mensagem: undefined })); }} erro={erros.mensagem} />
        {erros.envio && <Aviso tipo="perigo" icone={Warning}><p role="alert">{erros.envio}</p></Aviso>}
        <BotaoPrincipal icone={PaperPlaneTilt} onClick={enviar} disabled={enviando} aria-busy={enviando || undefined}>{enviando ? 'Enviando…' : 'Enviar pergunta'}</BotaoPrincipal>
      </section>
    </Pagina>
  );
}
