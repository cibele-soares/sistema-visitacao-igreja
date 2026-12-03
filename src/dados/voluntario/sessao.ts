import { VOLUNTEER_EXPIRES_KEY, VOLUNTEER_TOKEN_KEY } from "@/lib/volunteer-session";

export function limparSessaoVoluntario(): void {
  sessionStorage.removeItem(VOLUNTEER_TOKEN_KEY);
  sessionStorage.removeItem(VOLUNTEER_EXPIRES_KEY);
}

export function salvarSessaoVoluntario(token: string, expiraEm: string): void {
  sessionStorage.setItem(VOLUNTEER_TOKEN_KEY, token);
  sessionStorage.setItem(VOLUNTEER_EXPIRES_KEY, expiraEm);
}

// Há token guardado, mas já vencido (chamar antes de lerTokenVoluntario, que o apaga).
export function sessaoVoluntarioExpirou(): boolean {
  const expira = sessionStorage.getItem(VOLUNTEER_EXPIRES_KEY);
  return !!sessionStorage.getItem(VOLUNTEER_TOKEN_KEY) && !!expira && new Date(expira).getTime() <= Date.now();
}

export function lerTokenVoluntario(): string | null {
  const token = sessionStorage.getItem(VOLUNTEER_TOKEN_KEY);
  if (!token) return null;
  const expira = sessionStorage.getItem(VOLUNTEER_EXPIRES_KEY);
  if (expira && new Date(expira).getTime() <= Date.now()) {
    limparSessaoVoluntario();
    return null;
  }
  return token;
}
