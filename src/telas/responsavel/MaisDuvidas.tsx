import { ArrowCounterClockwise, Check, CheckCircle, Clock, Phone, Warning, WhatsappLogo } from '@/componentes/icones';
import { useEffect, useState } from 'react';
import { Aviso } from '@/componentes/Aviso';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { Etiqueta } from '@/componentes/Etiqueta';
import { Pagina } from '@/componentes/Pagina';
import { useAreaResponsavel } from '@/dados/responsavel/AreaResponsavel';
import { linkTelefone } from '@/telas/voluntario/DetalheVisita';
import { linkWhatsApp } from '@/util/telefone';
import { useEnvio } from '@/util/useEnvio';

const ABAS = [
  { valor: false, rotulo: 'Pendentes', icone: Clock },
  { valor: true, rotulo: 'Respondidas', icone: CheckCircle },
];

export function MaisDuvidas() {
  const { estado, acoes, recarregar } = useAreaResponsavel();
  const [respondidas, setRespondidas] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const { enviar, enviando, erro, limparErro } = useEnvio();
  const lista = estado.duvidas.filter((d) => d.respondida === respondidas);

  // Dúvida nova chega por fora (formulário do site): abrir a tela traz a lista do banco.
  useEffect(() => { recarregar().catch(() => {}); }, [recarregar]);

  const mover = async (fn: () => Promise<void>, texto: string) => {
    setMensagem('');
    if (await enviar(fn)) setMensagem(texto);
  };

  return (
    <Pagina titulo="Dúvidas recebidas" largo>
      <div className="grid grid-cols-2 gap-2 sm:max-w-md" role="group" aria-label="Situação da dúvida">
        {ABAS.map(({ valor, rotulo, icone: Icone }) => (
          <button key={rotulo} type="button" aria-pressed={respondidas === valor} onClick={() => { setRespondidas(valor); setMensagem(''); limparErro(); }}
            className={`flex min-h-toque items-center justify-center gap-2 rounded-botao border-2 text-corpo font-bold ${respondidas === valor ? 'border-primaria bg-primaria text-sobre-primaria' : 'border-primaria bg-cartao text-primaria'}`}>
            <Icone className="h-6 w-6" aria-hidden="true" />
            {rotulo} ({estado.duvidas.filter((d) => d.respondida === valor).length})
          </button>
        ))}
      </div>

      <p role="status" aria-live="polite" className="text-corpo font-bold text-sucesso">{mensagem}</p>
      {erro && <Aviso tipo="perigo" icone={Warning}><p role="alert">{erro}</p></Aviso>}

      {lista.length === 0 ? (
        <p className="text-corpo text-secundario">{respondidas ? 'Nenhuma dúvida respondida ainda.' : 'Nenhuma dúvida esperando resposta.'}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {lista.map((d) => (
            <article key={d.id} aria-label={d.mensagem} className="flex flex-col gap-3 rounded-cartao border-2 border-borda bg-cartao p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="text-titulo">{d.mensagem}</h2>
                {d.respondida && <Etiqueta tipo="sucesso" icone={CheckCircle}>Respondida</Etiqueta>}
              </div>
              <p className="text-corpo text-secundario">{d.nome || 'Sem nome'} · {d.telefone}</p>
              <div className="mt-auto flex flex-col gap-2">
                <BotaoPrincipal variante="secundario" icone={Phone} href={linkTelefone(d.telefone)}>Ligar</BotaoPrincipal>
                <BotaoPrincipal variante="secundario" icone={WhatsappLogo} href={linkWhatsApp(d.telefone)}>WhatsApp</BotaoPrincipal>
                {d.respondida ? (
                  <BotaoPrincipal variante="secundario" icone={ArrowCounterClockwise} disabled={enviando} onClick={() => void mover(() => acoes.reabrirDuvida(d.id), 'Dúvida voltou para Pendentes.')}>
                    Voltar para pendentes
                  </BotaoPrincipal>
                ) : (
                  <BotaoPrincipal icone={Check} disabled={enviando} onClick={() => void mover(() => acoes.marcarDuvidaRespondida(d.id), 'Dúvida movida para Respondidas.')}>
                    Marcar como respondida
                  </BotaoPrincipal>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </Pagina>
  );
}
