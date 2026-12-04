export const ERRO_MUDOU = "Essa visita mudou enquanto você mexia. A lista foi atualizada.";
export const ERRO_REDE = "Não foi possível salvar. Confira a internet e tente de novo.";

// A frase para a pessoa sai da mensagem do banco; o que não reconhecemos é tratado como falha de rede.
export function textoDoErro(e: unknown): string {
  const { message = "", code = "" } = (typeof e === "object" && e ? e : {}) as { message?: string; code?: string };
  if (message.includes("Estoque insuficiente para concluir") || message.includes("Disponível para reserva")) {
    return "Falta alimento no estoque para esta cesta. Tire itens da cesta ou marque que a cesta não foi entregue.";
  }
  if (message.includes("Solicitação não encontrada")) return "Esse pedido já foi resolvido por outra pessoa. A lista foi atualizada.";
  if (message.includes("Visita não encontrada") || message.includes("não está mais registrada") || message.includes("já foi concluída")) {
    return ERRO_MUDOU;
  }
  if (code === "23503") return "Esse item está ligado a outros dados e não pode ser removido.";
  if (message.includes("Nome do grupo inválido")) return "O nome do grupo precisa ter pelo menos 2 letras.";
  return ERRO_REDE;
}
