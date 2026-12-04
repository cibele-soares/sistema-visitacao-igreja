import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { supabase } from '@/integrations/supabase/client';
import { areaJson } from '@/test/area-voluntario';
import { renderRota } from '@/test/render';

const rpc = vi.mocked(supabase.rpc) as unknown as ReturnType<typeof vi.fn>;
const INFO = { podeControlarAlimentos: true, meusAlimentos: [] };

// area: o que voluntario_area devolve; acao: resposta das RPCs de escrita.
function responder(area: unknown = areaJson(), acao?: (nome: string) => Promise<{ data: unknown; error: unknown }>) {
  rpc.mockImplementation(async (nome: string) => {
    if (nome === 'voluntario_area') return { data: area, error: null };
    if (nome === 'voluntario_alimentos_info') return { data: INFO, error: null };
    return acao ? acao(nome) : { data: areaDepois(), error: null };
  });
}
// Resposta das RPCs de escrita: a vis1 já aparece como registrada.
const areaDepois = () => {
  const a = areaJson();
  return { ...a, visitas: a.visitas.map((v, i) => (i === 0 ? { ...v, realizada: true, observacoes: 'Família bem.', cestaEntregue: true } : v)) };
};
const abrir = (rota: string) => renderRota(rota, { tokenVoluntario: 'tok' });
const continuar = () => userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
const chamadas = (nome: string) => rpc.mock.calls.filter((c) => c[0] === nome);

async function ateConfirmarSim() {
  await userEvent.click(await screen.findByRole('button', { name: /Sim, visitei/ }));
  await continuar();
  await userEvent.click(screen.getByRole('button', { name: /^Sim/ }));
  await continuar();
  await userEvent.click(screen.getByRole('button', { name: /Família bem/ }));
  await continuar();
  await userEvent.type(screen.getByLabelText('Pedido de oração'), 'Pela saúde');
  await continuar();
}

beforeEach(() => { sessionStorage.clear(); rpc.mockReset(); responder(); });

describe('Início do voluntário', () => {
  it('mostra a próxima visita e os contadores', async () => {
    abrir('/app');
    expect(await screen.findByRole('heading', { name: 'Olá, Ana' })).toBeInTheDocument();
    const proxima = screen.getByRole('region', { name: 'Sua próxima visita' });
    expect(within(proxima).getByText('Dona Maria')).toBeInTheDocument();
    expect(within(proxima).getAllByRole('link')).toHaveLength(1);
    expect(within(proxima).getByRole('link', { name: 'Ver endereço e telefone' })).toHaveAttribute('href', '/app/visitas/vis1');
    expect(screen.getByLabelText('2 visitas faltam')).toBeInTheDocument();
    expect(screen.getByLabelText('1 visita feita')).toBeInTheDocument();
    expect(screen.getByLabelText('1 visita não feita')).toBeInTheDocument();
  });
  it('sem visitas pendentes, avisa', async () => {
    const a = areaJson();
    responder({ ...a, visitas: a.visitas.filter((v) => v.realizada || v.naoRealizada) });
    abrir('/app');
    expect(await screen.findByText(/Você não tem visitas marcadas/)).toBeInTheDocument();
  });
  it('só com visita sem dia, a próxima mostra Sem dia marcado', async () => {
    const a = areaJson();
    responder({ ...a, visitas: a.visitas.slice(1, 2) });
    abrir('/app');
    const proxima = await screen.findByRole('region', { name: 'Sua próxima visita' });
    expect(within(proxima).getByText('Sem dia marcado')).toBeInTheDocument();
  });
});

describe('Minhas visitas', () => {
  it('filtra por status', async () => {
    abrir('/app/visitas');
    expect(await screen.findAllByRole('article')).toHaveLength(2);
    await userEvent.click(screen.getByRole('button', { name: /Feitas/ }));
    expect(screen.getAllByRole('article')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: /Não feitas/ }));
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(screen.getByText('Seu José')).toBeInTheDocument();
  });
  it('a visita sem dia aparece por último em Faltam, com Sem dia marcado', async () => {
    abrir('/app/visitas');
    const cartoes = await screen.findAllByRole('article');
    expect(within(cartoes[0]).getByText('Dona Maria')).toBeInTheDocument();
    expect(within(cartoes[1]).getByText('Seu José')).toBeInTheDocument();
    expect(within(cartoes[1]).getByText('Sem dia marcado')).toBeInTheDocument();
  });
  it('mostrar=feitas abre no filtro Feitas', async () => {
    abrir('/app/visitas?mostrar=feitas');
    expect(await screen.findByRole('button', { name: /Feitas/ })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('Detalhe da visita', () => {
  it('mostra título, mapa e ligar junto do endereço, cesta e as duas ações do fim', async () => {
    abrir('/app/visitas/vis1');
    expect(await screen.findByRole('heading', { level: 1, name: 'Visita a Dona Maria' })).toBeInTheDocument();
    const endereco = screen.getByText('Rua A, 10').closest('section')!;
    expect(within(endereco).getByRole('link', { name: 'Abrir no mapa' })).toHaveAttribute('href', expect.stringContaining('google.com/maps'));
    expect(within(endereco).getByRole('link', { name: 'Ligar para a família' })).toHaveAttribute('href', 'tel:+5511988880001');
    expect(screen.getByText('2 kg de Arroz')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Registrar visita' })).toHaveAttribute('href', '/app/visitas/vis1/registrar');
    expect(screen.getByRole('link', { name: 'Não consegui visitar' })).toHaveAttribute('href', '/app/visitas/vis1/registrar?nao=1');
  });
  it('visita feita mostra o relato e não mostra Registrar', async () => {
    abrir('/app/visitas/vis3');
    expect(await screen.findByText('Tudo bem')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Registrar visita' })).not.toBeInTheDocument();
  });
  it('visita não feita mostra o motivo', async () => {
    abrir('/app/visitas/vis4');
    expect(await screen.findByText('Não estava em casa')).toBeInTheDocument();
  });
  it('visita sem dia mostra Sem dia marcado e pode ser registrada', async () => {
    abrir('/app/visitas/vis2');
    expect(await screen.findByText('Sem dia marcado')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Registrar visita' })).toBeInTheDocument();
  });
  it('id inexistente mostra aviso', async () => {
    abrir('/app/visitas/nada');
    expect(await screen.findByText('Essa visita não foi encontrada.')).toBeInTheDocument();
  });
});

describe('Registrar visita', () => {
  it('visita que não está na lista do voluntário não é encontrada', async () => {
    abrir('/app/visitas/outra/registrar');
    expect(await screen.findByText('Essa visita não foi encontrada.')).toBeInTheDocument();
  });
  it('a visita sem dia pode ser registrada', async () => {
    abrir('/app/visitas/vis2/registrar');
    expect(await screen.findByRole('heading', { name: 'A visita aconteceu?' })).toBeInTheDocument();
  });
  it('caminho Sim: registra com os dados e abre Visita registrada', async () => {
    abrir('/app/visitas/vis1/registrar');
    expect(await screen.findByRole('progressbar', { name: 'Passo 1' })).toBeInTheDocument();
    await ateConfirmarSim();
    expect(screen.getByText('Família bem.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar registro' }));
    expect(await screen.findByRole('heading', { name: 'Visita registrada' })).toBeInTheDocument();
    expect(chamadas('voluntario_finalizar_visita')[0][1]).toMatchObject({
      p_token: 'tok', p_visita_id: 'vis1', p_cesta_entregue: true, p_observacoes: 'Família bem.', p_pedido_oracao: 'Pela saúde',
    });
  });
  it('caminho Sim exige o relato', async () => {
    abrir('/app/visitas/vis1/registrar');
    await userEvent.click(await screen.findByRole('button', { name: /Sim, visitei/ }));
    await continuar();
    await userEvent.click(screen.getByRole('button', { name: /^Não/ }));
    await continuar();
    await continuar();
    expect(screen.getByRole('alert')).toHaveTextContent('Conte em poucas palavras como foi a visita.');
  });
  it('no pedido de oração há um botão só: Continuar sem pedido quando está vazio', async () => {
    abrir('/app/visitas/vis1/registrar');
    await userEvent.click(await screen.findByRole('button', { name: /Sim, visitei/ }));
    await continuar();
    await userEvent.click(screen.getByRole('button', { name: /^Sim/ }));
    await continuar();
    await userEvent.click(screen.getByRole('button', { name: /Família bem/ }));
    await continuar();
    expect(screen.getByRole('button', { name: 'Continuar sem pedido' })).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Pedido de oração'), 'Pela saúde');
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeInTheDocument();
  });
  it('Não consegui visitar, Ninguém em casa: chama a RPC com o motivo', async () => {
    abrir('/app/visitas/vis1/registrar');
    await userEvent.click(await screen.findByRole('button', { name: /Não consegui visitar/ }));
    await continuar();
    expect(screen.getByRole('progressbar', { name: 'Passo 2 de 3' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Ninguém em casa/ }));
    await continuar();
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar registro' }));
    expect(await screen.findByRole('heading', { name: 'Visita registrada' })).toBeInTheDocument();
    expect(chamadas('voluntario_marcar_visita_nao_realizada')[0][1]).toMatchObject({ p_visita_id: 'vis1', p_motivo: 'Ninguém em casa' });
  });
  it('Não consegui visitar abre direto no motivo', async () => {
    abrir('/app/visitas/vis1/registrar?nao=1');
    expect(await screen.findByRole('heading', { name: 'O que aconteceu?' })).toBeInTheDocument();
  });
  it('passo 1 sem escolha mostra erro', async () => {
    abrir('/app/visitas/vis1/registrar');
    await screen.findByRole('heading', { name: 'A visita aconteceu?' });
    await continuar();
    expect(screen.getByRole('alert')).toHaveTextContent('Escolha uma das opções.');
  });
  it('visita que não está pendente mostra aviso em vez do formulário', async () => {
    abrir('/app/visitas/vis3/registrar');
    expect(await screen.findByText('Essa visita já foi registrada.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continuar' })).not.toBeInTheDocument();
  });
  it('falha de rede: mostra o alerta, mantém os dados e o segundo clique chama de novo', async () => {
    let falhar = true;
    responder(areaJson(), async () => (falhar ? { data: null, error: { message: 'Failed to fetch' } } : { data: areaDepois(), error: null }));
    abrir('/app/visitas/vis1/registrar');
    await ateConfirmarSim();
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar registro' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível salvar. Confira a internet e tente de novo.');
    expect(screen.getByText('Família bem.')).toBeInTheDocument();
    expect(screen.getByText('Pela saúde')).toBeInTheDocument();
    falhar = false;
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar registro' }));
    expect(await screen.findByRole('heading', { name: 'Visita registrada' })).toBeInTheDocument();
    expect(chamadas('voluntario_finalizar_visita')).toHaveLength(2);
  });
  it('erro de estoque mostra a frase de estoque', async () => {
    responder(areaJson(), async () => ({ data: null, error: { message: 'Estoque insuficiente de Arroz' } }));
    abrir('/app/visitas/vis1/registrar');
    await ateConfirmarSim();
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar registro' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Falta alimento no estoque para esta cesta. Avise o responsável.');
  });
  it('toque duplo chama a RPC uma vez só e mostra Salvando', async () => {
    let soltar: (v: { data: unknown; error: unknown }) => void = () => {};
    responder(areaJson(), () => new Promise((r) => { soltar = r; }));
    abrir('/app/visitas/vis1/registrar');
    await ateConfirmarSim();
    await userEvent.dblClick(screen.getByRole('button', { name: 'Confirmar registro' }));
    expect(screen.getByRole('button', { name: 'Salvando…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Salvando…' })).toHaveAttribute('aria-busy', 'true');
    expect(chamadas('voluntario_finalizar_visita')).toHaveLength(1);
    soltar({ data: areaDepois(), error: null });
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Visita registrada' })).toBeInTheDocument());
  });
});

describe('Visita registrada', () => {
  it('visita pendente volta para Minhas visitas', async () => {
    abrir('/app/visitas/vis1/registrada');
    expect(await screen.findByRole('heading', { level: 1, name: 'Minhas visitas' })).toBeInTheDocument();
  });
  it('visita feita mostra o agradecimento', async () => {
    abrir('/app/visitas/vis3/registrada');
    expect(await screen.findByRole('heading', { name: 'Visita registrada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver minhas visitas' })).toHaveAttribute('href', '/app/visitas?mostrar=feitas');
  });
  it('visita não feita aponta para as não feitas', async () => {
    abrir('/app/visitas/vis4/registrada');
    expect(await screen.findByRole('link', { name: 'Ver minhas visitas' })).toHaveAttribute('href', '/app/visitas?mostrar=nao-feitas');
  });
});

const comPresentes = (presentes: string[]) => {
  const a = areaJson();
  return { ...a, visitas: a.visitas.map((v, i) => (i === 0 ? { ...v, presentes } : v)) };
};
const outroLider = () => ({ ...areaJson(), grupos: [{ id: 'g1', nome: 'Grupo Norte', liderId: 'v2', voluntarioIds: ['v1', 'v2'] }] });

describe('Meu grupo', () => {
  it('mostra o grupo, o líder e Ligar só para os colegas', async () => {
    abrir('/app/grupo');
    expect(await screen.findByRole('heading', { name: 'Grupo Norte' })).toBeInTheDocument();
    expect(screen.getByText('Líder: Ana Lima')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ligar para Bruno Reis' })).toHaveAttribute('href', 'tel:+5511999990002');
    expect(screen.queryByRole('link', { name: 'Ligar para Ana Lima' })).not.toBeInTheDocument();
  });
  it('quem não é líder não vê Visitas do grupo', async () => {
    responder(outroLider());
    abrir('/app/grupo');
    await screen.findByRole('heading', { name: 'Grupo Norte' });
    expect(screen.queryByRole('heading', { name: 'Visitas do grupo' })).not.toBeInTheDocument();
  });
  it('o líder vê as visitas feitas, de hoje e sem dia, e não as não feitas', async () => {
    abrir('/app/grupo');
    await screen.findByRole('heading', { name: 'Visitas do grupo' });
    expect(screen.getAllByRole('group', { name: /Quem foi na visita a/ })).toHaveLength(3);
    expect(screen.getByRole('group', { name: 'Quem foi na visita a Seu José?' })).toBeInTheDocument();
    expect(screen.getByText('Sem dia marcado')).toBeInTheDocument();
  });
  it('líder marca a presença de um colega e chama a RPC', async () => {
    responder(areaJson(), async () => ({ data: comPresentes(['v1', 'v2']), error: null }));
    abrir('/app/grupo');
    const [visita] = await screen.findAllByRole('group', { name: 'Quem foi na visita a Dona Maria?' });
    const bruno = within(visita).getByLabelText('Bruno Reis');
    expect(bruno).not.toBeChecked();
    await userEvent.click(bruno);
    await waitFor(() => expect(bruno).toBeChecked());
    expect(chamadas('voluntario_alternar_presenca')[0][1]).toMatchObject({ p_visita_id: 'vis1', p_voluntario_id: 'v2' });
  });
  it('enquanto salva a caixa fica desabilitada; erro mostra a frase e desfaz', async () => {
    let falhar!: (r: { data: unknown; error: unknown }) => void;
    responder(areaJson(), () => new Promise((resolve) => { falhar = resolve; }));
    abrir('/app/grupo');
    const [visita] = await screen.findAllByRole('group', { name: 'Quem foi na visita a Dona Maria?' });
    const bruno = within(visita).getByLabelText('Bruno Reis');
    await userEvent.click(bruno);
    expect(bruno).toBeDisabled();
    falhar({ data: null, error: { message: 'falha' } });
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível salvar a presença. Tente de novo.');
    expect(bruno).toBeEnabled();
    expect(bruno).not.toBeChecked();
  });
  it('presente que não é colega do grupo é ignorado', async () => {
    responder(comPresentes(['v1', 'v9']));
    abrir('/app/grupo');
    const [visita] = await screen.findAllByRole('group', { name: 'Quem foi na visita a Dona Maria?' });
    expect(within(visita).getAllByRole('checkbox')).toHaveLength(2);
  });
});

describe('Alimentos', () => {
  it('quem controla alimentos vê a lista Alimentos que cadastrei', async () => {
    responder();
    rpc.mockImplementation(async (nome: string) => ({
      data: nome === 'voluntario_area' ? areaJson() : { podeControlarAlimentos: true, meusAlimentos: [{ id: 'a1', nome: 'Arroz', quantidade: 40, unidade: 'kg', casaOracao: 'Vale Verde', dataEntrada: '2026-11-01' }] },
      error: null,
    }));
    abrir('/app/alimentos');
    expect(await screen.findByRole('heading', { name: 'Alimentos que cadastrei' })).toBeInTheDocument();
    expect(screen.getByText('40 kg · Vale Verde')).toBeInTheDocument();
  });
  it('sem permissão de alimentos, /app/alimentos vai para /app', async () => {
    const a = areaJson();
    responder({ ...a, voluntario: { ...a.voluntario, podeControlarAlimentos: false } });
    abrir('/app/alimentos');
    expect(await screen.findByRole('heading', { name: 'Olá, Ana' })).toBeInTheDocument();
  });
  it('salvar chama voluntario_criar_alimento e mostra Alimento salvo', async () => {
    responder(areaJson(), async () => ({ data: { podeControlarAlimentos: true, meusAlimentos: [] }, error: null }));
    abrir('/app/alimentos/novo');
    await userEvent.click(await screen.findByRole('button', { name: /Feijão/ }));
    await continuar();
    await userEvent.click(within(screen.getByRole('main')).getByRole('button', { name: 'Mais' }));
    await continuar();
    await userEvent.click(screen.getByRole('button', { name: /^kg/ }));
    await continuar();
    await userEvent.click(screen.getByRole('button', { name: /Vale Verde/ }));
    await continuar();
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alimento' }));
    expect(await screen.findByRole('heading', { name: 'Alimento salvo' })).toBeInTheDocument();
    expect(chamadas('voluntario_criar_alimento')[0][1]).toMatchObject({ p_nome: 'Feijão', p_quantidade: 2, p_unidade: 'kg', p_casa_oracao: 'Vale Verde' });
  });
  it('erro ao salvar mostra o alerta e deixa tentar de novo', async () => {
    responder(areaJson(), async () => ({ data: null, error: { message: 'falha' } }));
    abrir('/app/alimentos/novo');
    await userEvent.click(await screen.findByRole('button', { name: /Arroz/ }));
    await continuar();
    await continuar();
    await userEvent.click(screen.getByRole('button', { name: /^kg/ }));
    await continuar();
    await userEvent.click(screen.getByRole('button', { name: /Vale Verde/ }));
    await continuar();
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alimento' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível salvar.');
    expect(screen.getByRole('button', { name: 'Salvar alimento' })).toBeEnabled();
  });
});
