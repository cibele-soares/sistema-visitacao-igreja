import { formatarTelefone, linkTelefone, linkWhatsApp, telefoneValido } from './telefone';

describe('formatarTelefone', () => {
  it('aplica a máscara de celular com 11 dígitos', () => {
    expect(formatarTelefone('19999991234')).toBe('(19) 99999-1234');
  });
  it('aplica a máscara de fixo com 10 dígitos', () => {
    expect(formatarTelefone('1933331234')).toBe('(19) 3333-1234');
  });
  it('ignora letras e símbolos', () => {
    expect(formatarTelefone('19abc9999x91234')).toBe('(19) 99999-1234');
  });
  it('corta o que passa de 11 dígitos', () => {
    expect(formatarTelefone('199999912345678')).toBe('(19) 99999-1234');
  });
  it('formata parcialmente enquanto digita', () => {
    expect(formatarTelefone('1')).toBe('(1');
    expect(formatarTelefone('199')).toBe('(19) 9');
    expect(formatarTelefone('')).toBe('');
  });
});

describe('telefoneValido', () => {
  it('aceita celular e fixo formatados', () => {
    expect(telefoneValido('(19) 99999-1234')).toBe(true);
    expect(telefoneValido('(19) 3333-1234')).toBe(true);
  });
  it('rejeita incompleto, vazio e com letras', () => {
    expect(telefoneValido('(19) 9999')).toBe(false);
    expect(telefoneValido('')).toBe(false);
    expect(telefoneValido('(19) 9999a-1234')).toBe(false);
  });
});

describe('linkWhatsApp', () => {
  it('não repete o 55 quando o número já vem com o código do país', () => {
    expect(linkWhatsApp('+55 19 99999-1234')).toBe('https://wa.me/5519999991234');
    expect(linkWhatsApp('551933331234')).toBe('https://wa.me/551933331234');
  });
  it('DDD 55 com 11 dígitos continua recebendo o 55 do país', () => {
    expect(linkWhatsApp('(55) 99999-1234')).toBe('https://wa.me/5555999991234');
  });
  it('usa só os dígitos com o 55 do Brasil', () => {
    expect(linkWhatsApp('(19) 99999-1234')).toBe('https://wa.me/5519999991234');
  });
});

describe('linkTelefone', () => {
  it('não repete o 55 quando o número já vem com o código do país', () => {
    expect(linkTelefone('+55 19 99999-1234')).toBe('tel:+5519999991234');
    expect(linkTelefone('551933331234')).toBe('tel:+551933331234');
  });
  it('usa só os dígitos com o 55 do Brasil', () => {
    expect(linkTelefone('(19) 99999-1234')).toBe('tel:+5519999991234');
    expect(linkTelefone('(55) 99999-1234')).toBe('tel:+5555999991234');
  });
});
