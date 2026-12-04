import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Aviso } from '@/componentes/Aviso';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { Campo } from '@/componentes/Campo';
import { Info, Warning } from '@/componentes/icones';
import { Pagina } from '@/componentes/Pagina';
import { lerTokenVoluntario, salvarSessaoVoluntario } from '@/dados/voluntario/sessao';
import { supabase } from '@/integrations/supabase/client';

export function Entrar() {
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const navigate = useNavigate();
  const aviso = (useLocation().state as { aviso?: string } | null)?.aviso;

  if (lerTokenVoluntario()) return <Navigate to="/app" replace />;

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    const limpo = codigo.trim().toUpperCase();
    if (limpo.length < 6) {
      setErro('Digite o código completo.');
      return;
    }
    setErro('');
    setEnviando(true);
    try {
      const { data, error } = await supabase.rpc('voluntario_login', { p_codigo: limpo });
      if (error) throw error;
      const sessao = data?.[0];
      if (!sessao) throw new Error('Sem sessão');
      salvarSessaoVoluntario(sessao.token, sessao.expires_at);
      navigate('/app', { replace: true });
    } catch (e) {
      const msg = (e as { message?: string })?.message ?? '';
      setErro(msg.includes('Código inválido')
        ? 'Esse código não existe. Confira com o responsável do seu grupo.'
        : 'Não foi possível entrar. Confira a internet e tente de novo.');
      setEnviando(false);
    }
  };

  return (
    <Pagina titulo="Entrar" voltarPara="/">
      {aviso && <Aviso tipo="info" icone={Info}>{aviso}</Aviso>}
      <form onSubmit={entrar} noValidate className="flex flex-col gap-6">
        <Campo
          id="codigo"
          rotulo="Código de entrada"
          exemplo="Você recebeu esse código do responsável do seu grupo."
          value={codigo}
          onChange={(e) => { setCodigo(e.target.value.toUpperCase()); setErro(''); }}
          autoComplete="one-time-code"
          autoCapitalize="characters"
          maxLength={12}
          className="text-center text-[28px] font-bold uppercase tracking-[0.3em]"
        />
        {erro && (
          <Aviso tipo="perigo" icone={Warning}>
            <span role="alert" className="font-bold">{erro}</span>
          </Aviso>
        )}
        <BotaoPrincipal type="submit" disabled={enviando} aria-busy={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</BotaoPrincipal>
      </form>
      <BotaoPrincipal para="/admin/login" variante="secundario">Sou responsável</BotaoPrincipal>
    </Pagina>
  );
}
