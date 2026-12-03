import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { supabase } from '@/integrations/supabase/client';
import { tabelasResponsavel } from '@/test/area-responsavel';
import { renderRota } from '@/test/render';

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
