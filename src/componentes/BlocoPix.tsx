import QRCode from 'qrcode';
import { useEffect, useId, useMemo, useState } from 'react';
import { CaretDown, Copy } from '@/componentes/icones';
import { PIX_CHAVE, PIX_CIDADE, PIX_NOME } from '@/lib/pix-igreja';
import { criarPayloadPix } from '@/util/pix';
import { BotaoPrincipal } from './BotaoPrincipal';

const COMO_PAGAR = [
  'Toque em "Copiar chave PIX".',
  'Abra o aplicativo do seu banco, entre em PIX e escolha pagar com chave.',
  'Cole a chave, confira o nome do recebedor, digite o valor e confirme.',
];

function cor(nome: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(nome).trim() || '#000000';
}

// Celular primeiro: copiar a chave é o caminho mais curto. O QR Code só serve a quem paga de outro aparelho,
// por isso fica guardado em "Ver QR Code" abaixo de md e aparece aberto a partir de md (só CSS, sem matchMedia).
export function BlocoPix() {
  const payload = useMemo(() => criarPayloadPix(PIX_CHAVE, PIX_NOME, PIX_CIDADE), []);
  const [qr, setQr] = useState('');
  const [aviso, setAviso] = useState('');
  const [paraCopiar, setParaCopiar] = useState('');
  const [qrAberto, setQrAberto] = useState(false);
  const idQr = useId();

  useEffect(() => {
    QRCode.toString(payload, { type: 'svg', margin: 1, color: { dark: cor('--cor-texto'), light: cor('--cor-cartao') } })
      .then((svg) => setQr(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`))
      .catch(() => setQr(''));
  }, [payload]);

  const copiar = async (texto: string, mensagem: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      setParaCopiar('');
      setAviso(mensagem);
    } catch {
      // Sem permissão de copiar (navegador antigo, app embutido): mostra o código para copiar à mão.
      setParaCopiar(texto);
      setAviso('Não deu para copiar. Toque e segure o código abaixo para copiar.');
    }
  };

  return (
    <div className="flex flex-col gap-6 md:grid md:grid-cols-[auto_1fr] md:items-start md:gap-8">
      <div className="flex flex-col gap-5 md:order-2">
        <BotaoPrincipal variante="destaque" icone={Copy} onClick={() => void copiar(PIX_CHAVE, 'Chave PIX copiada. Agora cole no app do banco.')} className="sm:w-auto sm:self-start">Copiar chave PIX</BotaoPrincipal>
        <dl className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <dt className="text-apoio font-bold text-secundario">Chave PIX (aleatória)</dt>
            <dd className="m-0 break-all rounded-botao border-2 border-borda bg-cartao px-4 py-3 text-titulo tracking-wide">{PIX_CHAVE}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-apoio font-bold text-secundario">Recebedor</dt>
            <dd className="m-0 text-corpo">{PIX_NOME}</dd>
          </div>
        </dl>
        <button
          type="button"
          onClick={() => void copiar(payload, 'Código copia e cola copiado. Agora cole no app do banco.')}
          className="flex min-h-toque items-center gap-2 self-start text-corpo font-bold text-primaria underline underline-offset-4"
        >
          <Copy className="h-5 w-5 shrink-0" aria-hidden="true" />Copiar o código copia e cola
        </button>
        <p role="status" aria-live="polite" className={`min-h-[1.5em] text-corpo font-bold ${paraCopiar ? 'text-perigo' : 'text-sucesso'}`}>{aviso}</p>
        {paraCopiar && (
          <textarea
            aria-label="Código para copiar"
            readOnly
            rows={3}
            value={paraCopiar}
            onFocus={(evento) => evento.currentTarget.select()}
            className="w-full break-all rounded-botao border-2 border-borda bg-cartao p-3 text-corpo text-texto"
          />
        )}
        <div className="flex flex-col gap-3">
          <h3 className="text-titulo">Como pagar</h3>
          <ol className="flex flex-col gap-3">
            {COMO_PAGAR.map((texto, i) => (
              <li key={texto} className="flex items-start gap-3 text-corpo">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-botao bg-primaria font-bold text-sobre-primaria" aria-hidden="true">{i + 1}</span>
                <span><span className="sr-only">Passo {i + 1}: </span>{texto}</span>
              </li>
            ))}
          </ol>
        </div>
        <p className="text-corpo">Depois de pagar, pode fechar esta página. Obrigado!</p>
      </div>

      <div className="flex flex-col gap-3 md:order-1">
        <button
          type="button"
          aria-expanded={qrAberto}
          aria-controls={idQr}
          onClick={() => setQrAberto((aberto) => !aberto)}
          className="flex min-h-toque items-center justify-between gap-3 rounded-botao border-2 border-borda bg-cartao px-4 text-corpo font-bold text-primaria md:hidden"
        >
          Ver QR Code
          <CaretDown className={`h-6 w-6 shrink-0 ${qrAberto ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        <figure id={idQr} className={`m-0 flex-col items-center gap-3 self-center rounded-cartao border-2 border-borda bg-cartao p-4 md:flex md:self-start ${qrAberto ? 'flex' : 'hidden'}`}>
          {qr ? (
            <img src={qr} alt="QR Code do PIX da igreja" width={232} height={232} className="h-[232px] w-[232px]" />
          ) : (
            <div className="h-[232px] w-[232px] animate-pulse rounded-botao bg-superficie" aria-hidden="true" />
          )}
          <figcaption className="text-apoio text-secundario">Aponte a câmera do app do banco</figcaption>
        </figure>
      </div>
    </div>
  );
}
