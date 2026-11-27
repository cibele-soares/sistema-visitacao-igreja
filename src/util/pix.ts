// PIX "copia e cola" (BR Code, padrão EMV do Banco Central). Portado de cibele-soares/sistema-visitacao-igreja.

function normalizar(valor: string, limite: number): string {
  return valor
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 .-]/g, '')
    .slice(0, limite)
    .trimEnd();
}

function campo(id: string, valor: string): string {
  return `${id}${String(valor.length).padStart(2, '0')}${valor}`;
}

export function crc16(valor: string): string {
  let crc = 0xffff;
  for (let i = 0; i < valor.length; i += 1) {
    crc ^= valor.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function criarPayloadPix(chave: string, recebedor: string, cidade: string): string {
  const chaveLimpa = chave.trim();
  if (!chaveLimpa) throw new Error('A chave PIX não pode ficar vazia.');

  const semCrc = [
    campo('00', '01'),
    campo('26', campo('00', 'BR.GOV.BCB.PIX') + campo('01', chaveLimpa)),
    campo('52', '0000'),
    campo('53', '986'),
    campo('58', 'BR'),
    campo('59', normalizar(recebedor, 25) || 'IGREJA'),
    campo('60', normalizar(cidade, 15) || 'BRASIL'),
    campo('62', campo('05', '***')),
    '6304',
  ].join('');

  return semCrc + crc16(semCrc);
}
