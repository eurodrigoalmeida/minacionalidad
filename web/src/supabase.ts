import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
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
