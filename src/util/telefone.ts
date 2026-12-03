export function formatarTelefone(valor: string): string {
  const nums = valor.replace(/\D/g, '').slice(0, 11);
  if (nums.length === 0) return '';
  if (nums.length <= 2) return `(${nums}`;
  if (nums.length <= 7) return `(${nums.slice(0, 2)}) ${nums.slice(2)}`;
  if (nums.length <= 10) return `(${nums.slice(0, 2)}) ${nums.slice(2, 6)}-${nums.slice(6)}`;
  return `(${nums.slice(0, 2)}) ${nums.slice(2, 7)}-${nums.slice(7)}`;
}

export function telefoneValido(tel: string): boolean {
  return /^\(\d{2}\) \d{4,5}-\d{4}$/.test(tel);
}

export function linkWhatsApp(telefone: string): string {
  const nums = telefone.replace(/\D/g, '');
  const jaTemPais = nums.startsWith('55') && (nums.length === 12 || nums.length === 13);
  return `https://wa.me/${jaTemPais ? '' : '55'}${nums}`;
}
