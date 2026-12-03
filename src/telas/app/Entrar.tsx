import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Aviso } from '@/componentes/Aviso';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { Campo } from '@/componentes/Campo';
import { Info, Warning } from '@/componentes/icones';
import { Pagina } from '@/componentes/Pagina';
import { useAuth } from '@/context/AuthContext';
import { lerTokenVoluntario, limparSessaoVoluntario, salvarSessaoVoluntario } from '@/dados/voluntario/sessao';
import { supabase } from '@/integrations/supabase/client';

const FALHA = 'Não foi possível entrar. Confira a internet e tente de novo.';

export function Entrar() {
  const [params, setParams] = useSearchParams();
  const { isAdmin } = useAuth();
  const aviso = (useLocation().state as { aviso?: string } | null)?.aviso;
  // O token é lido uma vez: o login do responsável precisa poder apagá-lo sem a tela já ter saído daqui.
  const [temToken] = useState(() => !!lerTokenVoluntario());
  const comoResponsavel = params.get('como') === 'responsavel';

  if (isAdmin || temToken) return <Navigate to="/app" replace />;

  return (
    <Pagina titulo="Entrar" voltarPara="/">
      {aviso && <Aviso tipo="info" icone={Info}>{aviso}</Aviso>}
      {comoResponsavel ? <EntrarResponsavel /> : <EntrarComCodigo />}
      <BotaoPrincipal variante="secundario" onClick={() => setParams(comoResponsavel ? {} : { como: 'responsavel' }, { replace: true })}>
        {comoResponsavel ? 'Tenho um código' : 'Sou responsável'}
      </BotaoPrincipal>
    </Pagina>
  );
}

function EntrarComCodigo() {
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const navigate = useNavigate();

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
        : FALHA);
      setEnviando(false);
    }
  };

  return (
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
  );
}

function EntrarResponsavel() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const navigate = useNavigate();

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !senha) {
      setErro('Escreva o e-mail e a senha.');
      return;
    }
    setErro('');
    setEnviando(true);
    try {
      const { error } = await signIn(email.trim(), senha);
      if (error) {
        setErro(error.includes('Invalid login')
          ? 'E-mail ou senha errados.'
          : error.includes('administrativo') ? 'Esse e-mail não tem acesso de responsável.' : FALHA);
        setEnviando(false);
        return;
      }
      limparSessaoVoluntario();
      navigate('/app', { replace: true });
    } catch {
      setErro(FALHA);
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={entrar} noValidate className="flex flex-col gap-6">
      <Campo id="email" rotulo="E-mail" type="email" autoComplete="username" value={email} onChange={(e) => { setEmail(e.target.value); setErro(''); }} />
      <Campo id="senha" rotulo="Senha" type="password" autoComplete="current-password" value={senha} onChange={(e) => { setSenha(e.target.value); setErro(''); }} />
      {erro && (
        <Aviso tipo="perigo" icone={Warning}>
          <span role="alert" className="font-bold">{erro}</span>
        </Aviso>
      )}
      <BotaoPrincipal type="submit" disabled={enviando} aria-busy={enviando}>{enviando ? 'Entrando...' : 'Entrar'}</BotaoPrincipal>
    </form>
  );
}
