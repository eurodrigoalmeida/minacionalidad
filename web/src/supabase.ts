import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

export const supabase = createClient(url, key, {
  // pkce: a volta do Google/Apple chega como ?code= (não mexe no # das telas)
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
});

/** Cria a conta por e-mail já confirmada (função criar-conta) e entra. */
export async function criarContaEmail(email: string, password: string) {
  const r = await fetch(`${url}/functions/v1/criar-conta`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: key },
    body: JSON.stringify({ email, password }),
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body.error || 'server');
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error('login');
}

/** Marca que a pessoa voltou do e-mail de "Esqueci minha senha" (o Supabase junta o ?code= a este endereço). */
export const PARAM_NOVA_SENHA = 'nova-senha';
export const veioTrocarSenha = () => new URLSearchParams(window.location.search).has(PARAM_NOVA_SENHA);
export function limparParamNovaSenha() {
  const u = new URL(window.location.href);
  u.searchParams.delete(PARAM_NOVA_SENHA); u.searchParams.delete('code');
  window.history.replaceState(null, '', u.pathname + u.search + u.hash);
}

/** Manda o e-mail com o link para criar uma senha nova. */
export async function pedirTrocaSenha(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/?${PARAM_NOVA_SENHA}=1` });
  if (error) throw new Error(error.message);
}

/** Grava a senha nova de quem entrou pelo link do e-mail. */
export async function salvarNovaSenha(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (!error) return;
  const code = (error as { code?: string }).code || '';
  throw new Error(code === 'same_password' ? 'igual' : code === 'weak_password' ? 'password' : 'server');
}

/** Entrar com Google ou Apple: sai para a tela deles e volta para o site já logado. */
export async function entrarCom(provider: 'google' | 'apple') {
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: window.location.origin + '/' },
  });
  if (error) throw new Error(error.message);
}
