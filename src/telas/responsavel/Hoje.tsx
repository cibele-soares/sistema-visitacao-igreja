import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Portas } from '@/componentes/Portas';
import { Aviso } from '@/componentes/Aviso';
import { BotaoPrincipal } from '@/componentes/BotaoPrincipal';
import { Campo } from '@/componentes/Campo';
import { CalendarPlus, CaretRight, CheckCircle, Warning } from '@/componentes/icones';
import { Pagina } from '@/componentes/Pagina';
import { Tabela } from '@/componentes/Tabela';
import { useAreaResponsavel } from '@/dados/responsavel/AreaResponsavel';
import { ESTOQUE_BAIXO, pendenciasDoDia, pessoaDaVisita } from '@/dados/responsavel/regras';
import { ordenarVisitas } from '@/telas/voluntario/visitas';
import { useEnvio } from '@/util/useEnvio';
import { formatarDataLonga, formatarDataNumerica, hojeISO, quandoVisita } from '@/util/datas';

// Cada número leva para a tela onde ele se resolve.
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

function Numero({ valor, rotulo, aria, para, alerta = false }: { valor: string; rotulo: string; aria: string; para: string; alerta?: boolean }) {
  return (
    <Link to={para} aria-label={aria} className="flex flex-col gap-1 bg-cartao p-4">
      <span className={`text-tela leading-none ${alerta ? 'text-alerta' : 'text-texto'}`} aria-hidden="true">{valor}</span>
      <span className="text-apoio font-bold text-primaria underline underline-offset-4" aria-hidden="true">{rotulo}</span>
    </Link>
  );
}

function SaldoMercadoPago() {
  const { estado, acoes } = useAreaResponsavel();
  const [editando, setEditando] = useState(false);
  const [valor, setValor] = useState('');
  const [invalido, setInvalido] = useState('');
  const { enviar, enviando, erro, limparErro } = useEnvio();
  const saldo = estado.saldo.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  if (!editando) {
    return (
      <button
        type="button"
        onClick={() => { setValor(String(estado.saldo).replace('.', ',')); setInvalido(''); limparErro(); setEditando(true); }}
        className="flex flex-col gap-1 bg-cartao p-4 text-left"
      >
        <span className="text-tela leading-none">{saldo}</span>
        <span className="text-apoio font-bold text-secundario">Saldo Mercado Pago</span>
        <span className="text-apoio text-secundario">Atualizado em {formatarDataNumerica(estado.saldoAtualizadoEm)} · toque para editar</span>
      </button>
    );
  }

  return (
    <form
      aria-label="Editar saldo"
      className="col-span-2 flex flex-col gap-4 bg-cartao p-4"
      onSubmit={async (evento) => {
        evento.preventDefault();
        // O ponto é sempre separador de milhar; só a vírgula separa os centavos.
        const limpo = valor.trim().replace(/\./g, '');
        // "1.25" ou "10.5": o ponto só separa milhar, então 1 ou 2 dígitos depois dele é engano.
        if (/\.\d{1,2}(,|$)/.test(valor.trim()) || !/^\d+(,\d{1,2})?$/.test(limpo)) return setInvalido('Digite um valor válido. Exemplo: 1250,50');
        const numero = Number(limpo.replace(',', '.'));
        setInvalido('');
        // Na falha o formulário fica aberto, com o valor digitado.
        if (await enviar(() => acoes.atualizarSaldo(numero))) setEditando(false);
      }}
    >
      <Campo id="saldo" rotulo="Saldo Mercado Pago (R$)" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} erro={invalido} autoFocus />
      {erro && <Aviso tipo="perigo" icone={Warning}><p role="alert">{erro}</p></Aviso>}
      <div className="flex flex-col gap-2 sm:flex-row">
        <BotaoPrincipal type="submit" disabled={enviando}>Salvar saldo</BotaoPrincipal>
        <BotaoPrincipal variante="secundario" onClick={() => setEditando(false)} disabled={enviando}>Cancelar</BotaoPrincipal>
      </div>
    </form>
  );
}

export function Hoje() {
  const { estado, recarregar } = useAreaResponsavel();
  // Pedidos, dúvidas e saldo não vêm pelo tempo real: confere ao abrir.
  useEffect(() => { recarregar().catch(() => {}); }, [recarregar]);

  const marcadas = estado.visitas.filter((v) => v.status === 'falta');
  const feitas = estado.visitas.filter((v) => v.status === 'feita').length;
  const cestas = estado.visitas.filter((v) => v.registro?.cestaEntregue).length;
  const acabando = estado.alimentos.filter((a) => a.quantidade < ESTOQUE_BAIXO).length;
  const pendencias = pendenciasDoDia(estado);
  const proximas = ordenarVisitas(marcadas).slice(0, 5);
  const grupo = (id: string) => estado.grupos.find((g) => g.id === id)?.nome ?? '';

  return (
    <Pagina titulo="Painel" largo>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-corpo text-secundario first-letter:uppercase">{formatarDataLonga(hojeISO())}</p>
        <BotaoPrincipal icone={CalendarPlus} para="/app/visitas/nova" className="sm:w-auto">Marcar visita</BotaoPrincipal>
      </div>

      {/* Antes dos números: o que pede ação hoje, cada item já leva aonde se resolve. */}
      <section aria-labelledby="t-fazer" className="flex flex-col gap-3">
        <h2 id="t-fazer" className="text-secao">Para fazer hoje</h2>
        {pendencias.length === 0 ? (
          <p className="flex items-center gap-2 text-corpo font-bold text-sucesso">
            <CheckCircle className="h-6 w-6 shrink-0" aria-hidden="true" />Tudo em dia.
          </p>
        ) : (
          <ul className="flex flex-col gap-2 md:max-w-xl">
            {pendencias.map(({ texto, para }) => (
              <li key={para}>
                <Link to={para} className="flex min-h-toque items-center justify-between gap-3 rounded-cartao border-2 border-borda bg-cartao px-4 text-corpo font-bold text-primaria">
                  {texto}
                  <CaretRight className="h-6 w-6 shrink-0" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Números de hoje" className="grid grid-cols-2 gap-[2px] overflow-hidden rounded-cartao border-2 border-borda bg-superficie md:grid-cols-4">
        <Numero valor={String(marcadas.length)} rotulo="Visitas marcadas" aria={`${plural(marcadas.length, 'visita marcada', 'visitas marcadas')}`} para="/app/visitas" />
        <Numero valor={String(feitas)} rotulo="Visitas feitas" aria={`${plural(feitas, 'visita feita', 'visitas feitas')}`} para="/app/registros" />
        <Numero valor={String(cestas)} rotulo="Cestas entregues" aria={`${plural(cestas, 'cesta entregue', 'cestas entregues')}`} para="/app/registros" />
        <Numero valor={String(acabando)} rotulo="Itens acabando" aria={`${plural(acabando, 'item acabando', 'itens acabando')}`} para="/app/alimentos" alerta={acabando > 0} />
        <Numero valor={String(estado.pessoas.length)} rotulo="Famílias cadastradas" aria={`${plural(estado.pessoas.length, 'família cadastrada', 'famílias cadastradas')}`} para="/app/familias" />
        <Numero valor={String(estado.voluntarios.length)} rotulo="Voluntários" aria={`${plural(estado.voluntarios.length, 'voluntário', 'voluntários')}`} para="/app/voluntarios" />
        <Numero valor={String(estado.grupos.length)} rotulo="Grupos" aria={`${plural(estado.grupos.length, 'grupo', 'grupos')}`} para="/app/grupos" />
        <SaldoMercadoPago />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section aria-labelledby="t-proximas" className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 id="t-proximas" className="text-secao">Próximas visitas</h2>
            <Link to="/app/visitas" className="flex min-h-toque items-center text-corpo font-bold text-primaria underline underline-offset-4">Ver todas</Link>
          </div>
          <Tabela
            legenda="Próximas visitas"
            linhas={proximas}
            chave={(v) => v.id}
            vazio="Nenhuma visita marcada."
            colunas={[
              { titulo: 'Família', celula: (v) => pessoaDaVisita(estado, v).nome },
              { titulo: 'Quando', celula: (v) => quandoVisita(v.data, v.hora) },
              { titulo: 'Grupo', celula: (v) => grupo(v.grupoId) },
            ]}
          />
        </section>

        <section aria-labelledby="t-luzes" className="flex flex-col justify-between gap-4 rounded-cartao bg-primaria p-6 text-sobre-primaria">
          <div className="flex flex-col gap-2">
            <h2 id="t-luzes" className="text-secao">{feitas} {feitas === 1 ? 'porta aberta' : 'portas abertas'}</h2>
            <p className="text-corpo">Cada porta aberta é uma casa visitada pelos grupos.</p>
          </div>
          <Portas abertas={feitas} className="w-full" />
        </section>
      </div>
    </Pagina>
  );
}
