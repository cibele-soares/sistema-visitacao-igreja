import { useNavigate } from 'react-router-dom';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { useConfirmar } from '@/componentes/Confirmar';
import { SignOut } from '@/componentes/icones';
import { useSessao } from '@/dados/sessao';

// Fim do Perfil. Pede confirmação: no celular é fácil tocar sem querer.
export function SairDoSite() {
  const { sair } = useSessao();
  const navigate = useNavigate();
  const { pedir, elemento } = useConfirmar();
  return (
    <>
      <BotaoPrincipal
        variante="secundario"
        icone={SignOut}
        onClick={() => pedir({
          titulo: 'Sair do site?',
          texto: 'Para entrar de novo, digite o seu código.',
          rotuloAcao: 'Sair do site',
          icone: SignOut,
          aoConfirmar: () => { void sair().finally(() => navigate('/entrar', { replace: true })); },
        })}
      >
        Sair do site
      </BotaoPrincipal>
      {elemento}
    </>
  );
}
