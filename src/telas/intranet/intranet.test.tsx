import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { supabase } from '@/integrations/supabase/client';
import { tabelasResponsavel } from '@/test/area-responsavel';
import { ERRO_REDE } from '@/dados/responsavel/erros';
import { renderRota } from '@/test/render';
import { hojeISO } from '@/util/datas';

const rpc = vi.mocked(supabase.rpc) as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => { sessionStorage.clear(); rpc.mockReset(); rpc.mockResolvedValue({ data: null, error: null }); });

describe('Cestas do responsável', () => {
  it('o + de Arroz chama definir_item_cesta com quantidade 3', async () => {
    renderRota('/app/cestas', { responsavel: tabelasResponsavel() });
    const cartao = await screen.findByRole('region', { name: 'Cesta de Dona Maria' });
    await userEvent.click(within(cartao).getByRole('button', { name: 'Pôr mais 1 kg de Arroz' }));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('definir_item_cesta', { p_visita_id: 'vis-hoje', p_alimento_id: 'arroz', p_quantidade: 3 }));
  });
  it('o erro "Disponível para reserva" vira a frase do estoque e o campo volta para o valor salvo', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Estoque insuficiente. Disponível para reserva: 1' } });
    renderRota('/app/cestas', { responsavel: tabelasResponsavel() });
    const cartao = await screen.findByRole('region', { name: 'Cesta de Dona Maria' });
    await userEvent.click(within(cartao).getByRole('button', { name: 'Pôr mais 1 kg de Arroz' }));
    expect(await within(cartao).findByRole('alert')).toHaveTextContent('Só tem 1 kg de Arroz livre.');
    expect(within(cartao).getByLabelText('Quantidade de Arroz')).toHaveValue(2);
  });
  it('outro erro usa a frase do app e mantém o campo', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Failed to fetch' } });
    renderRota('/app/cestas', { responsavel: tabelasResponsavel() });
    const cartao = await screen.findByRole('region', { name: 'Cesta de Dona Maria' });
    await userEvent.click(within(cartao).getByRole('button', { name: 'Pôr mais 1 kg de Arroz' }));
    expect(await within(cartao).findByRole('alert')).toHaveTextContent('Não foi possível salvar. Confira a internet e tente de novo.');
    expect(within(cartao).getByLabelText('Quantidade de Arroz')).toHaveValue(2);
  });
  it('enquanto a chamada não volta, os botões e o campo do cartão ficam desabilitados', async () => {
    let soltar: (v: unknown) => void = () => {};
    rpc.mockImplementation(() => new Promise((ok) => { soltar = ok; }));
    renderRota('/app/cestas', { responsavel: tabelasResponsavel() });
    const cartao = await screen.findByRole('region', { name: 'Cesta de Dona Maria' });
    await userEvent.click(within(cartao).getByRole('button', { name: 'Pôr mais 1 kg de Arroz' }));
    expect(within(cartao).getByLabelText('Quantidade de Arroz')).toBeDisabled();
    expect(within(cartao).getByRole('button', { name: 'Tirar 1 kg de Arroz' })).toBeDisabled();
    expect(within(cartao).getByRole('button', { name: 'Pôr mais 1 kg de Arroz' })).toBeDisabled();
    soltar({ data: null, error: null });
    await waitFor(() => expect(within(cartao).getByLabelText('Quantidade de Arroz')).toBeEnabled());
  });
  it('a visita sem dia aparece com Sem dia marcado', async () => {
    renderRota('/app/cestas', { responsavel: tabelasResponsavel() });
    const cartao = await screen.findByRole('region', { name: 'Cesta de Seu João' });
    expect(within(cartao).getByText('Sem dia marcado')).toBeInTheDocument();
  });
  it('?visita=vis-hoje mostra só aquele cartão', async () => {
    renderRota('/app/cestas?visita=vis-hoje', { responsavel: tabelasResponsavel() });
    expect(await screen.findByRole('region', { name: 'Cesta de Dona Maria' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Cesta de Seu João' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver todas as cestas' })).toBeInTheDocument();
  });
});

describe('Registro pela intranet', () => {
  const ok = { data: null, error: null };
  const chamadasDe = (nome: string) => rpc.mock.calls.filter((c) => c[0] === nome);
  const preencher = async (relato: string, oracao = '') => {
    await userEvent.click(await screen.findByRole('button', { name: 'A visita aconteceu' }));
    await userEvent.type(screen.getByLabelText('Como foi'), relato);
    if (oracao) await userEvent.type(screen.getByLabelText('Pedido de oração'), oracao);
    await userEvent.click(screen.getByRole('button', { name: 'Cesta entregue' }));
  };

  it('registrar "A visita aconteceu" chama finalizar_visita com data, relato, oração e cesta', async () => {
    rpc.mockResolvedValue(ok);
    renderRota('/app/registros/vis-hoje', { responsavel: tabelasResponsavel() });
    await preencher('Foi bem', 'Saúde');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('finalizar_visita', {
      p_visita_id: 'vis-hoje', p_data_visita: hojeISO(), p_observacoes: 'Foi bem', p_pedido_oracao: 'Saúde', p_cesta_entregue: true,
    }));
    expect(await screen.findByRole('heading', { name: 'Registros de visitas' })).toBeInTheDocument();
    expect(screen.getByText('Registro de Dona Maria salvo.')).toBeInTheDocument();
  });
  it('visita sem dia também abre o formulário', async () => {
    renderRota('/app/registros/vis-semdia', { responsavel: tabelasResponsavel() });
    expect(await screen.findByText('Sem dia marcado')).toBeInTheDocument();
  });
  it('"A visita não aconteceu" chama marcar_visita_nao_realizada com o motivo', async () => {
    rpc.mockResolvedValue(ok);
    renderRota('/app/registros/vis-hoje', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'A visita não aconteceu' }));
    await userEvent.type(screen.getByLabelText('Motivo'), 'Ninguém em casa');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('marcar_visita_nao_realizada', { p_visita_id: 'vis-hoje', p_motivo: 'Ninguém em casa' }));
  });
  it('estoque insuficiente mostra a frase e mantém relato e oração', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Estoque insuficiente para concluir a visita' } });
    renderRota('/app/registros/vis-hoje', { responsavel: tabelasResponsavel() });
    await preencher('Foi bem', 'Saúde');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('Falta alimento no estoque para esta cesta. Tire itens da cesta ou marque que a cesta não foi entregue.');
    expect(screen.getByLabelText('Como foi')).toHaveValue('Foi bem');
    expect(screen.getByLabelText('Pedido de oração')).toHaveValue('Saúde');
  });
  it('falha de rede mantém tudo e o segundo clique tenta de novo', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { message: 'Failed to fetch' } }).mockResolvedValue(ok);
    renderRota('/app/registros/vis-hoje', { responsavel: tabelasResponsavel() });
    await preencher('Foi bem');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(ERRO_REDE);
    expect(screen.getByLabelText('Como foi')).toHaveValue('Foi bem');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    await waitFor(() => expect(chamadasDe('finalizar_visita')).toHaveLength(2));
    expect(await screen.findByRole('heading', { name: 'Registros de visitas' })).toBeInTheDocument();
  });
  it('toque duplo chama a RPC uma vez e o botão mostra Salvando', async () => {
    let soltar: (v: unknown) => void = () => {};
    rpc.mockImplementation(() => new Promise((r) => { soltar = r; }));
    renderRota('/app/registros/vis-hoje', { responsavel: tabelasResponsavel() });
    await preencher('Foi bem');
    const botao = screen.getByRole('button', { name: 'Salvar registro' });
    fireEvent.click(botao);
    fireEvent.click(botao);
    expect(await screen.findByRole('button', { name: /Salvando/ })).toBeDisabled();
    expect(chamadasDe('finalizar_visita')).toHaveLength(1);
    soltar(ok);
  });
  it('editar a visita feita atualiza visitas sem cesta_entregue e sem RPC', async () => {
    rpc.mockResolvedValue(ok);
    const { banco } = renderRota('/app/registros/vis-feita', { responsavel: tabelasResponsavel() });
    expect(await screen.findByText('Cesta entregue: Sim')).toBeInTheDocument();
    expect(screen.getByText('Para mudar a cesta, use Desfazer registro na lista.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cesta não entregue' })).not.toBeInTheDocument();
    const relato = screen.getByLabelText('Como foi');
    await userEvent.clear(relato);
    await userEvent.type(relato, 'Melhorou');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    await waitFor(() => expect(banco!.chamadas.some((c) => c.tabela === 'visitas' && c.acao === 'update')).toBe(true));
    const upd = banco!.chamadas.find((c) => c.tabela === 'visitas' && c.acao === 'update')!;
    expect(upd.valores).toEqual({ observacoes: 'Melhorou', pedido_oracao: 'Saúde', data_visita: '2026-11-20' });
    expect(upd.valores).not.toHaveProperty('cesta_entregue');
    expect(chamadasDe('reabrir_visita')).toHaveLength(0);
    expect(chamadasDe('finalizar_visita')).toHaveLength(0);
  });
  it('visita não feita mostra o aviso falando de Desfazer registro', async () => {
    renderRota('/app/registros/vis-naofeita', { responsavel: tabelasResponsavel() });
    expect(await screen.findByText(/Desfazer registro/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Salvar registro' })).not.toBeInTheDocument();
  });
  it('visita registrada por outra pessoa volta para a lista com a mensagem', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Visita já foi concluída' } });
    renderRota('/app/registros/vis-hoje', { responsavel: tabelasResponsavel() });
    await preencher('Foi bem');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    expect(await screen.findByRole('heading', { name: 'Registros de visitas' })).toBeInTheDocument();
    expect(screen.getByText('Essa visita mudou enquanto você mexia.')).toBeInTheDocument();
  });
  it('registro desfeito por outra pessoa na edição volta para a lista com a mensagem', async () => {
    const t = tabelasResponsavel();
    renderRota('/app/registros/vis-feita', { responsavel: t });
    await screen.findByText('Cesta entregue: Sim');
    t.visitas!.find((v) => v.id === 'vis-feita')!.realizada = false;
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    expect(await screen.findByRole('heading', { name: 'Registros de visitas' })).toBeInTheDocument();
    expect(screen.getByText('Essa visita mudou enquanto você mexia.')).toBeInTheDocument();
  });
  it('o dia da visita não aceita data futura', async () => {
    renderRota('/app/registros/vis-hoje', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'A visita aconteceu' }));
    expect(screen.getByLabelText('Dia da visita')).toHaveAttribute('max', hojeISO());
  });
  it('não realizada em visita que mudou volta para a lista com a mensagem', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Visita não encontrada' } });
    renderRota('/app/registros/vis-hoje', { responsavel: tabelasResponsavel() });
    await userEvent.click(await screen.findByRole('button', { name: 'A visita não aconteceu' }));
    await userEvent.type(screen.getByLabelText('Motivo'), 'Ninguém em casa');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar registro' }));
    expect(await screen.findByRole('heading', { name: 'Registros de visitas' })).toBeInTheDocument();
    expect(screen.getByText('Essa visita mudou enquanto você mexia.')).toBeInTheDocument();
  });
});
