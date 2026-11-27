import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { House, SignIn } from '@/componentes/icones';
import { Pagina } from '@/componentes/Pagina';

export function NaoEncontrada() {
  return (
    <Pagina titulo="Página não encontrada" voltarPara="/">
      <p className="text-corpo">Esse endereço não existe. Se você tinha um link antigo, entre de novo pelo código.</p>
      <BotaoPrincipal para="/entrar" icone={SignIn}>Entrar</BotaoPrincipal>
      <BotaoPrincipal para="/" variante="secundario" icone={House}>Ir para o início</BotaoPrincipal>
    </Pagina>
  );
}
