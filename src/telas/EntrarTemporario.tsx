import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { Users } from '@/componentes/icones';
import { Pagina } from '@/componentes/Pagina';

// Temporário: o PR 2 troca esta tela pela entrada de verdade.
export function EntrarTemporario() {
  return (
    <Pagina titulo="Entrar" voltarPara="/">
      <BotaoPrincipal para="/acesso" icone={Users}>Sou voluntário</BotaoPrincipal>
      <BotaoPrincipal para="/admin/login" variante="secundario">Sou responsável</BotaoPrincipal>
    </Pagina>
  );
}
