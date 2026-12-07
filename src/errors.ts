/**
 * Erro causado por quem usa a CLI (config inválida, argumento errado, path inexistente).
 * Vira exit 2 com a mensagem legível, sem stack. Qualquer outro erro é tratado como
 * erro interno e mostra o stack.
 */
export class UserError extends Error {
  override name = "UserError";
}
