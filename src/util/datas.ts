function paraISO(data: Date): string {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function deISO(iso: string): Date {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return new Date(ano, mes - 1, dia);
}

export function hojeISO(): string {
  return paraISO(new Date());
}

export function dataRelativaISO(dias: number): string {
  const data = new Date();
  data.setDate(data.getDate() + dias);
  return paraISO(data);
}

export function formatarDataCurta(iso: string): string {
  return deISO(iso).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function formatarDataLonga(iso: string): string {
  return deISO(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function formatarDataNumerica(iso: string): string {
  return deISO(iso).toLocaleDateString('pt-BR');
}

// Visitas sem dia marcado (data vazia) não têm data para formatar.
export function quandoVisita(data: string, hora: string): string {
  return data ? `${formatarDataCurta(data)}${hora ? ` às ${hora}` : ''}` : 'Sem dia marcado';
}
