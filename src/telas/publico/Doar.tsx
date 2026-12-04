import { BlocoPix } from '@/componentes/BlocoPix';
import { Pagina } from '@/componentes/Pagina';

export function Doar() {
  return (
    <Pagina titulo="Doar por PIX" voltarPara="/" largo>
      <p className="max-w-2xl text-corpo">Qualquer valor ajuda a montar as cestas básicas. O dinheiro vai direto para a conta da igreja.</p>
      <h2 className="text-secao">Dados do PIX da igreja</h2>
      <BlocoPix />
    </Pagina>
  );
}
