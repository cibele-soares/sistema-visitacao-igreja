import { dataRelativaISO, formatarDataCurta, formatarDataLonga, hojeISO, quandoVisita } from './datas';

describe('datas', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 9, 10, 12, 0, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('hojeISO devolve a data local em YYYY-MM-DD', () => {
    expect(hojeISO()).toBe('2026-10-10');
  });
  it('dataRelativaISO soma e subtrai dias', () => {
    expect(dataRelativaISO(1)).toBe('2026-10-11');
    expect(dataRelativaISO(-3)).toBe('2026-10-07');
    expect(dataRelativaISO(25)).toBe('2026-11-04');
  });
  it('formatarDataCurta mostra dia da semana, dia e mês', () => {
    expect(formatarDataCurta('2026-10-10')).toMatch(/sáb\.?,? 10 de out\.?/i);
  });
  it('quandoVisita não deixa "às" solto sem hora', () => {
    expect(quandoVisita('2026-10-10', '')).toMatch(/^sáb\.?,? 10 de out\.?$/i);
    expect(quandoVisita('2026-10-10', '14:00')).toMatch(/ às 14:00$/);
    expect(quandoVisita('', '')).toBe('Sem dia marcado');
  });
  it('formatarDataLonga mostra por extenso', () => {
    expect(formatarDataLonga('2026-10-10')).toMatch(/sábado, 10 de outubro/i);
  });
});
