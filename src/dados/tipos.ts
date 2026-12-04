export type StatusVisita = 'falta' | 'feita' | 'nao_feita';
export type StatusPedido = 'pendente' | 'analise';

export interface Pessoa {
  id: string;
  nome: string;
  telefone: string;
  endereco: string;
  bairro: string;
  situacao: string;
}

export interface Voluntario {
  id: string;
  nome: string;
  telefone: string;
  idade: number | null;
  casaOracao: string;
  disponibilidade: string;
  possuiCarro: boolean;
  codigo: string;
  controlaAlimentos: boolean;
}

export interface Grupo {
  id: string;
  nome: string;
  liderId: string;
  voluntarioIds: string[];
}

export interface ItemCesta {
  alimentoId: string;
  quantidade: number;
  nome?: string;
  unidade?: string;
}

export interface RegistroVisita {
  data: string;
  cestaEntregue: boolean;
  relato: string;
  pedidoOracao: string;
}

export interface Visita {
  id: string;
  pessoaId: string;
  grupoId: string;
  data: string;
  hora: string;
  status: StatusVisita;
  cesta: ItemCesta[];
  registro?: RegistroVisita;
  motivoNaoRealizada?: string;
  presentes?: string[];
}

export interface Alimento {
  id: string;
  nome: string;
  quantidade: number;
  unidade: string;
  casaOracao: string;
  cadastradoPor?: string; // nome de quem cadastrou
  entrada?: string;
}

export interface PessoaPendente {
  id: string;
  nome: string;
  telefone: string;
  endereco: string;
  necessidade: string;
  status: StatusPedido;
}

export interface VoluntarioPendente {
  id: string;
  nome: string;
  telefone: string;
  idade: number | null;
  casaOracao: string;
  disponibilidade: string;
  possuiCarro: boolean;
  status: StatusPedido;
}

export interface Duvida {
  id: string;
  nome: string;
  telefone: string;
  mensagem: string;
  respondida: boolean;
}

export interface Estado {
  pessoas: Pessoa[];
  voluntarios: Voluntario[];
  grupos: Grupo[];
  visitas: Visita[];
  alimentos: Alimento[];
  pessoasPendentes: PessoaPendente[];
  voluntariosPendentes: VoluntarioPendente[];
  duvidas: Duvida[];
  saldo: number;
  saldoAtualizadoEm: string;
  responsavel: { nome: string; telefone: string; email: string };
}

export type Sessao =
  | { perfil: 'voluntario'; voluntarioId: string }
  | { perfil: 'responsavel' }
  | null;
