import { crc16, criarPayloadPix } from './pix';

describe('PIX copia e cola (BR Code)', () => {
  it('CRC16-CCITT bate com o valor de referência', () => {
    expect(crc16('123456789')).toBe('29B1');
  });

  it('monta o payload com chave, recebedor, cidade e CRC', () => {
    const payload = criarPayloadPix('contato@example.com', 'Igreja Ação de Visitação', 'São Carlos');
    expect(payload).toMatch(/^000201/);
    expect(payload).toContain('0014BR.GOV.BCB.PIX0119contato@example.com');
    expect(payload).toContain('5303986');
    expect(payload).toContain('5924IGREJA ACAO DE VISITACAO');
    expect(payload).toContain('6010SAO CARLOS');
    const semCrc = payload.slice(0, -4);
    expect(semCrc.endsWith('6304')).toBe(true);
    expect(payload.slice(-4)).toBe(crc16(semCrc));
  });

  it('corta nome e cidade nos limites do padrão', () => {
    const payload = criarPayloadPix('chave', 'Nome muito comprido de igreja que passa do limite', 'Cidade com nome longo demais');
    expect(payload).toContain('5925NOME MUITO COMPRIDO DE IG');
    expect(payload).toContain('6015CIDADE COM NOME');
  });

  it('recusa chave vazia', () => {
    expect(() => criarPayloadPix('  ', 'Igreja', 'Cidade')).toThrow('A chave PIX não pode ficar vazia.');
  });
});
