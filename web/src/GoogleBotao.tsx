// Botão oficial do Google (Google Identity Services). A janela do Google mostra o domínio do site,
// não o do Supabase, sem precisar de domínio pago no Supabase.
import { useEffect, useRef } from 'react';
import { supabase } from './supabase';
import type { Lang } from './textos';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

type Gsi = {
  accounts: { id: {
    initialize: (o: Record<string, unknown>) => void;
    renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
  } };
};
declare global { interface Window { google?: Gsi } }

let carregando: Promise<void> | null = null;
function carregarGsi() {
  if (window.google?.accounts?.id) return Promise.resolve();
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

async function sha256(t: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** Sem VITE_GOOGLE_CLIENT_ID, devolve null e quem chamou usa o botão antigo (redirecionamento pelo Supabase). */
export const temGoogleDireto = () => !!CLIENT_ID;

export function GoogleBotao({ lang, largura = 400, erro }: { lang: Lang; largura?: number; erro: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const erroRef = useRef(erro);
  erroRef.current = erro;
  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        await carregarGsi();
        if (!vivo || !ref.current || !window.google) return;
        const nonce = crypto.randomUUID();
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          nonce: await sha256(nonce),
          callback: async ({ credential }: { credential: string }) => {
            const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: credential, nonce });
            if (error) erroRef.current();
          },
        });
        const w = Math.min(400, Math.max(200, ref.current.offsetWidth || largura));
        window.google.accounts.id.renderButton(ref.current, {
          type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with',
          logo_alignment: 'center', width: w, locale: lang === 'pt' ? 'pt-BR' : lang,
        });
      } catch { if (vivo) erroRef.current(); }
    })();
    return () => { vivo = false; };
  }, [lang, largura]);
  return <div ref={ref} style={{ display: 'flex', justifyContent: 'center', minHeight: 44, width: '100%' }} />;
}
