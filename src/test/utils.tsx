import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Clica num botão da gaveta aberta (Confirmar, Cancelar, Fechar...) e espera ela sumir:
// enquanto está aberta, o resto da tela fica aria-hidden e as consultas por papel não acham nada.
export async function responderGaveta(rotulo: string) {
  const gaveta = await screen.findByRole('dialog');
  await userEvent.click(within(gaveta).getByRole('button', { name: rotulo }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
}
