// Login com Google pelo nosso botão: abre a janela do próprio Google (que mostra o domínio do site,
// não o do Supabase), recebe um código e a função google-login troca pelo id_token.
import { useEffect, useRef } from 'react';
import { supabase } from './supabase';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
const URL_SUPA = import.meta.env.VITE_SUPABASE_URL as string;
const CHAVE = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

type CodeClient = { requestCode: () => void };
type Gsi = { accounts: { oauth2: { initCodeClient: (o: Record<string, unknown>) => CodeClient } } };
declare global { interface Window { google?: Gsi } }

let carregando: Promise<void> | null = null;
function carregarGsi() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!carregando) {
    carregando = new Promise((ok, falha) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = () => ok();
      s.onerror = () => { carregando = null; falha(new Error('gsi')); };
      document.head.appendChild(s);
    });
  }
  return carregando;
}

/** Sem VITE_GOOGLE_CLIENT_ID, o site usa o redirecionamento padrão do Supabase. */
export const temGoogleDireto = () => !!CLIENT_ID;

/** Devolve a função para o onClick do botão "Continuar com Google". */
export function useGoogleLogin(ativo: boolean, erro: () => void) {
  const cliente = useRef<CodeClient | null>(null);
  const erroRef = useRef(erro);
  erroRef.current = erro;

  useEffect(() => {
    if (!ativo || !CLIENT_ID) return;
    let vivo = true;
    carregarGsi().then(() => {
      if (!vivo || !window.google) return;
      cliente.current = window.google.accounts.oauth2.initCodeClient({
        client_id: CLIENT_ID,
        scope: 'openid email profile',
        ux_mode: 'popup',
        callback: async (r: { code?: string; error?: string }) => {
          if (!r.code) { if (r.error && r.error !== 'access_denied') erroRef.current(); return; }
          try {
            const res = await fetch(`${URL_SUPA}/functions/v1/google-login`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', apikey: CHAVE },
              body: JSON.stringify({ code: r.code }),
            });
            const b = await res.json().catch(() => ({}));
            if (!res.ok || !b.id_token) throw new Error('troca');
            const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: b.id_token });
            if (error) throw error;
          } catch { erroRef.current(); }
        },
        error_callback: (e: { type?: string }) => { if (e?.type !== 'popup_closed') erroRef.current(); },
      });
    }).catch(() => {});
    return () => { vivo = false; };
  }, [ativo]);

  return () => {
    if (cliente.current) cliente.current.requestCode();
    else erroRef.current();
  };
}
