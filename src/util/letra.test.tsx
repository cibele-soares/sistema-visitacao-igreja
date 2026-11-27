import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LetraProvider, useLetra } from './letra';

function Botao() {
  const { maior, alternar } = useLetra();
  return (
    <button type="button" aria-pressed={maior} onClick={alternar}>
      Letra maior
    </button>
  );
}

test('alternar liga e desliga o atributo data-letra no html', async () => {
  render(
    <LetraProvider>
      <Botao />
    </LetraProvider>,
  );
  const botao = screen.getByRole('button', { name: 'Letra maior' });
  expect(document.documentElement.dataset.letra).toBe('normal');
  await userEvent.click(botao);
  expect(document.documentElement.dataset.letra).toBe('maior');
  expect(botao).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(botao);
  expect(document.documentElement.dataset.letra).toBe('normal');
});
