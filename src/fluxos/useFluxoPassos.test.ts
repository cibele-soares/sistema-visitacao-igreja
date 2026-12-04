import { act, renderHook } from '@testing-library/react';
import { useFluxoPassos } from './useFluxoPassos';

test('avança, valida, volta e reinicia', () => {
  const { result } = renderHook(() => useFluxoPassos(3, { nome: '' }));
  expect(result.current.passo).toBe(1);

  let ok = true;
  act(() => { ok = result.current.avancar((d) => (d.nome ? null : 'Falta o nome.')); });
  expect(ok).toBe(false);
  expect(result.current.passo).toBe(1);
  expect(result.current.erro).toBe('Falta o nome.');

  act(() => result.current.atualizar({ nome: 'Ana' }));
  expect(result.current.erro).toBe('');

  act(() => { ok = result.current.avancar((d) => (d.nome ? null : 'Falta o nome.')); });
  expect(ok).toBe(true);
  expect(result.current.passo).toBe(2);

  act(() => { result.current.avancar(); });
  act(() => { result.current.avancar(); });
  expect(result.current.passo).toBe(3);

  act(() => result.current.voltar());
  expect(result.current.passo).toBe(2);

  act(() => result.current.reiniciar());
  expect(result.current.passo).toBe(1);
  expect(result.current.dados.nome).toBe('');
});

test('pode começar num passo adiante e voltar dele', () => {
  const { result } = renderHook(() => useFluxoPassos(3, { nome: '' }, 2));
  expect(result.current.passo).toBe(2);
  act(() => result.current.voltar());
  expect(result.current.passo).toBe(1);
});
