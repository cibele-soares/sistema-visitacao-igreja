import { supabase } from "@/integrations/supabase/client";

// Sem .select(): o visitante anônimo só tem permissão de inserir, não de ler.
function falhou(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export async function indicarFamilia(d: { nome: string; telefone: string; endereco: string; observacoes: string }) {
  const { error } = await supabase.from("pessoas_pendentes").insert(d);
  falhou(error);
}

export async function solicitarVoluntariado(d: {
  nome: string; telefone: string; idade: number; casaOracao: string; disponibilidade: string; possuiCarro: boolean;
}) {
  const { casaOracao, possuiCarro, ...resto } = d;
  const { error } = await supabase
    .from("voluntarios_pendentes")
    .insert({ ...resto, casa_oracao: casaOracao, possui_carro: possuiCarro });
  falhou(error);
}

export async function enviarDuvida(d: { nome: string; telefone: string; mensagem: string }) {
  const { error } = await supabase.from("duvidas").insert(d);
  falhou(error);
}
