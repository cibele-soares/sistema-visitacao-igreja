import { Check } from '@/componentes/icones';
import { useState } from 'react';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { Campo } from '@/componentes/Campo';
import { CampoTelefone } from '@/componentes/CampoTelefone';
import { Pagina } from '@/componentes/Pagina';
import { useAreaResponsavel } from '@/dados/responsavel/AreaResponsavel';
import { SairDoSite } from '@/telas/app/SairDoSite';
import { useEnvio } from '@/util/useEnvio';

const SENHA_MINIMA = 8;
const caixa = 'flex flex-col gap-6 rounded-cartao border-2 border-borda bg-cartao p-4';

export function MaisPerfil() {
  const { estado, acoes } = useAreaResponsavel();
  const [nome, setNome] = useState(estado.responsavel.nome);
  const [telefone, setTelefone] = useState(estado.responsavel.telefone);
  const [erroNome, setErroNome] = useState('');
  const [msgDados, setMsgDados] = useState('');
  const dados = useEnvio();

  const [senha, setSenha] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [erroSenha, setErroSenha] = useState('');
  const [erroConfirmar, setErroConfirmar] = useState('');
  const [msgSenha, setMsgSenha] = useState('');
  const troca = useEnvio();

  return (
    <Pagina titulo="Meu perfil">
      <form
        aria-labelledby="t-dados"
        className={caixa}
        onSubmit={async (evento) => {
          evento.preventDefault();
          setMsgDados('');
          if (!nome.trim()) {
            setErroNome('Escreva seu nome.');
            return;
          }
          setErroNome('');
          if (await dados.enviar(() => acoes.salvarPerfil({ nome: nome.trim(), telefone }))) setMsgDados('Dados salvos.');
        }}
      >
        <h2 id="t-dados" className="text-secao">Dados pessoais</h2>
        <p className="text-corpo">E-mail: {estado.responsavel.email}</p>
        <Campo id="nome" rotulo="Nome" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} erro={erroNome || dados.erro} />
        <CampoTelefone id="telefone" rotulo="Telefone" valor={telefone} aoMudar={setTelefone} />
        <BotaoPrincipal type="submit" icone={Check} disabled={dados.enviando}>Salvar dados</BotaoPrincipal>
        <p role="status" aria-live="polite" className="text-corpo font-bold text-sucesso">{msgDados}</p>
      </form>

      <form
        aria-labelledby="t-senha"
        className={caixa}
        onSubmit={async (evento) => {
          evento.preventDefault();
          setMsgSenha('');
          const curta = senha.length < SENHA_MINIMA ? `A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.` : '';
          const diferente = !curta && confirmar !== senha ? 'As duas senhas estão diferentes.' : '';
          setErroSenha(curta);
          setErroConfirmar(diferente);
          if (curta || diferente) return;
          let igual = false;
          const ok = await troca.enviar(async () => {
            try {
              await acoes.alterarSenha(senha);
            } catch (e) {
              // Esse erro tem frase própria (o useEnvio só conhece os erros de dados).
              if (!(e as Error).message?.includes('different')) throw e;
              igual = true;
            }
          });
          if (igual) setErroSenha('A nova senha precisa ser diferente da atual.');
          else if (ok) {
            setSenha('');
            setConfirmar('');
            setMsgSenha('Senha alterada.');
          }
        }}
      >
        <h2 id="t-senha" className="text-secao">Alterar senha</h2>
        <Campo id="nova-senha" rotulo="Nova senha" type="password" autoComplete="new-password" exemplo={`Pelo menos ${SENHA_MINIMA} caracteres.`} value={senha} onChange={(e) => setSenha(e.target.value)} erro={erroSenha || troca.erro} />
        <Campo id="confirmar-senha" rotulo="Confirmar nova senha" type="password" autoComplete="new-password" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} erro={erroConfirmar} />
        <BotaoPrincipal type="submit" icone={Check} disabled={troca.enviando}>Alterar senha</BotaoPrincipal>
        <p role="status" aria-live="polite" className="text-corpo font-bold text-sucesso">{msgSenha}</p>
      </form>
      <SairDoSite />
    </Pagina>
  );
}
