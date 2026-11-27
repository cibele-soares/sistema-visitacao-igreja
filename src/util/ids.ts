let contador = 0;

export function gerarId(prefixo: string): string {
  contador += 1;
  return `${prefixo}-${Date.now().toString(36)}-${contador}`;
}

export function gerarCodigo(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}
