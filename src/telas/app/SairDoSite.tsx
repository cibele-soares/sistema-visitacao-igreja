import { useNavigate } from 'react-router-dom';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { useConfirmar } from '@/componentes/Confirmar';
import { SignOut } from '@/componentes/icones';
import { useSessao } from '@/dados/sessao';

// Fim do Perfil. Pede confirmação: no celular é fácil tocar sem querer.
export function SairDoSite() {
  const { sair, perfil } = useSessao();
  const navigate = useNavigate();
  const { pedir, elemento } = useConfirmar();
  return (
    <>
      <BotaoPrincipal
        variante="secundario"
        icone={SignOut}
        onClick={() => pedir({
          titulo: 'Sair do site?',
          texto: perfil === 'responsavel' ? 'Para entrar de novo, use seu e-mail e senha.' : 'Para entrar de novo, digite o seu código.',
          rotuloAcao: 'Sair do site',
          icone: SignOut,
          aoConfirmar: () => { void sair().finally(() => navigate(perfil === 'responsavel' ? '/entrar?como=responsavel' : '/entrar', { replace: true })); },
        })}
      >
        Sair do site
      </BotaoPrincipal>
      {elemento}
    </>
  );
}
