// Senha: campo com "Mostrar", lista de requisitos que vai se marcando e confirmação.
// Os requisitos são os mesmos do Supabase Auth (Sign In / Providers > Email):
// mínimo 8 caracteres + "Lowercase, uppercase letters and digits" (só letras sem acento contam, como lá).
import { useState } from 'react';
import { useT } from './store';
import type { Chave } from './i18n';

export const REGRAS: { k: Chave; ok: (s: string) => boolean }[] = [
  { k: 'req8', ok: (s) => /^[\s\S]{8,}$/.test(s) },
  { k: 'reqMin', ok: (s) => /[a-z]/.test(s) },
  { k: 'reqMai', ok: (s) => /[A-Z]/.test(s) },
  { k: 'reqNum', ok: (s) => /[0-9]/.test(s) },
];
export const senhaForte = (s: string) => /^[\s\S]{0,72}$/.test(s) && REGRAS.every((r) => r.ok(s));

export function CampoSenha({ rotulo, valor, onChange, placeholder, nova, cor, id }: {
  rotulo: string; valor: string; onChange: (v: string) => void; placeholder?: string; nova?: boolean; cor: string; id?: string;
}) {
  const t = useT();
  const [ver, setVer] = useState(false);
  return (
    <label className="rot" style={{ color: cor }}>{rotulo}
      <span style={{ position: 'relative', display: 'block' }}>
        <input id={id} className="campo" type={ver ? 'text' : 'password'} autoComplete={nova ? 'new-password' : 'current-password'} value={valor}
          onChange={(e) => onChange(e.target.value)} placeholder={placeholder} style={{ paddingRight: 104 }} aria-describedby={id ? id + '-req' : undefined} />
        <button type="button" onClick={() => setVer(!ver)} style={{ position: 'absolute', right: 8, top: 7, height: 38, padding: '0 12px', border: 0, borderRadius: 8, background: '#F0EFEF', color: '#65103B', fontWeight: 600, fontSize: 14 }}>{ver ? t('esconder') : t('mostrar')}</button>
      </span>
    </label>
  );
}

function Item({ ok, texto, escuro }: { ok: boolean; texto: string; escuro?: boolean }) {
  const t = useT();
  const cor = ok ? (escuro ? '#B8F0C9' : '#1E7A3C') : escuro ? '#F2E3EB' : '#6E6868';
  return (
    <li style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 15, fontWeight: ok ? 700 : 500, color: cor, transition: 'color .15s' }}>
      <span aria-hidden style={{ width: 22, height: 22, flex: '0 0 22px', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: ok ? '#1E7A3C' : 'transparent', border: ok ? 0 : `2px solid ${escuro ? '#F2E3EB' : '#B5B1B1'}`, transition: 'background .15s' }}>
        {ok && <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
      </span>
      <span>{texto}<span className="sr-only"> ({ok ? t('reqOk') : t('reqFalta')})</span></span>
    </li>
  );
}

/** Lista que vai se marcando enquanto a pessoa digita (e a linha "as duas senhas são iguais"). */
export function Requisitos({ senha, confirma, escuro, id }: { senha: string; confirma?: string; escuro?: boolean; id?: string }) {
  const t = useT();
  return (
    <div id={id} aria-live="polite" style={{ background: escuro ? 'rgba(255,255,255,0.10)' : '#F7F5F5', borderRadius: 12, padding: '12px 14px' }}>
      <p style={{ margin: '0 0 8px', fontSize: 14, fontWeight: 700, color: escuro ? '#FFFFFF' : '#4A4344' }}>{t('reqTitulo')}</p>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 7 }}>
        {REGRAS.map((r) => <Item key={r.k} ok={r.ok(senha)} texto={t(r.k)} escuro={escuro} />)}
        {confirma !== undefined && <Item ok={!!confirma && confirma === senha} texto={t(confirma && confirma !== senha ? 'senhasDiferentes' : 'senhasIguais')} escuro={escuro} />}
      </ul>
    </div>
  );
}
