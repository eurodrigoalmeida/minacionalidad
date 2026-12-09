// Marca e peças pequenas reutilizadas pelas telas.
import { useEffect, useState, type ReactNode } from 'react';
import { useAssinatura } from './store';

const VERMELHO = '#ED1C2A';
const AMARELO = '#FEBE10';

const faixa = (a: number, b: number, cor: string) => (
  <path d={`M14 ${41 + a}H57C66.5 ${41 + a} 66.5 ${31 + a} 76 ${31 + a}H106V${31 + b}H76C66.5 ${31 + b} 66.5 ${41 + b} 57 ${41 + b}H14Z`} fill={cor} />
);
const FAIXAS = <>{faixa(0, 12, VERMELHO)}{faixa(12, 36, AMARELO)}{faixa(36, 48, VERMELHO)}</>;

/** Símbolo da marca: a bandeira em degrau. Sempre sobre fundo claro. */
export function Bandeira({ h }: { h: number }) {
  return <svg width={Math.round((h * 104) / 76)} height={h} viewBox="8 22 104 76" aria-hidden="true" style={{ flex: 'none' }}>{FAIXAS}</svg>;
}

/** Ícone: a bandeira dentro do quadrado branco, para fundos coloridos. */
export function Icone({ s }: { s: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 120 120" aria-hidden="true" style={{ flex: 'none' }}>
      <rect width="120" height="120" rx="27" fill="#FFFFFF" />
      <g transform="translate(60 60) scale(0.95) translate(-60 -60)">{FAIXAS}</g>
    </svg>
  );
}

/** Nome numa cor só, com um respiro entre "Mi" e "Nacionalidad" (vermelho no claro, branco no vinho).
 * Com a assinatura ligada no painel, aparece "by HolaNomad" embaixo, alinhado à direita. */
export function NomeMarca({ size, color = VERMELHO }: { size: number; color?: string }) {
  const assinatura = useAssinatura();
  const nome = (
    <span className="gs" style={{ fontWeight: 500, fontSize: size, letterSpacing: '-0.01em', lineHeight: 1, whiteSpace: 'nowrap', color }}>
      <span aria-hidden style={{ marginRight: '0.24em' }}>Mi</span><span aria-hidden>Nacionalidad</span>
    </span>
  );
  if (!assinatura) return <span role="img" aria-label="Mi Nacionalidad" style={{ display: 'inline-flex' }}>{nome}</span>;
  return (
    <span role="img" aria-label="Mi Nacionalidad by HolaNomad" style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-end', lineHeight: 1 }}>
      {nome}
      <span aria-hidden className="gs" style={{ fontSize: Math.max(11, Math.round(size * 0.42)), marginTop: Math.round(size * 0.18), whiteSpace: 'nowrap', color: color.toUpperCase() === '#FFFFFF' ? '#F2B8CF' : '#65103B' }}>
        <span style={{ fontWeight: 400 }}>by </span><span style={{ fontWeight: 500 }}>HolaNomad</span>
      </span>
    </span>
  );
}

/** Logo completo. `tile` usa o ícone no quadrado branco (para fundo vermelho ou amarelo). */
export function Logo({ h, size, color = VERMELHO, tile = false }: { h: number; size: number; color?: string; tile?: boolean }) {
  return (
    <span role="img" aria-label="Mi Nacionalidad" style={{ display: 'inline-flex', alignItems: 'center', gap: tile ? 10 : 8 }}>
      {tile ? <Icone s={h} /> : <Bandeira h={h} />}<NomeMarca size={size} color={color} />
    </span>
  );
}

export function Titulo({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <h1 className="h1" style={{ margin: 0, fontSize: 36, lineHeight: 1.15, color: '#65103B' }}>{children}</h1>
      {sub && <p style={{ margin: 0, fontSize: 18, color: '#4A4344', lineHeight: 1.5 }}>{sub}</p>}
    </div>
  );
}

/** Bandeira redonda do país (sprite). */
export function Flag({ pos }: { pos: string }) {
  return <span className="flag" aria-hidden="true" style={{ backgroundPosition: pos }} />;
}

export function AppleIco({ c = '#000000', s = 22 }: { c?: string; s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"><path fill={c} d="M16.37 12.6c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.18-1.73-1.35-.14-2.64.8-3.33.8-.69 0-1.74-.78-2.86-.76-1.47.02-2.83.86-3.59 2.17-1.53 2.66-.39 6.59 1.1 8.75.73 1.05 1.6 2.24 2.74 2.2 1.1-.04 1.51-.71 2.84-.71 1.32 0 1.7.71 2.86.69 1.18-.02 1.93-1.07 2.65-2.13.84-1.22 1.18-2.4 1.2-2.46-.03-.01-2.3-.88-2.31-3.51zM14.2 6.13c.6-.73 1.01-1.75.9-2.76-.87.04-1.92.58-2.54 1.31-.56.65-1.05 1.68-.92 2.67.97.08 1.96-.49 2.56-1.22z" /></svg>
  );
}
export function GoogleIco({ s = 22 }: { s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.6a4.8 4.8 0 0 1-2.1 3.1v2.6h3.4c2-1.8 3.1-4.5 3.1-7.5z" /><path fill="#34A853" d="M12 22c2.8 0 5.2-.9 6.9-2.5l-3.4-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.7v2.7A10 10 0 0 0 12 22z" /><path fill="#FBBC05" d="M6.2 13.6a6 6 0 0 1 0-3.8V7.1H2.7a10 10 0 0 0 0 9.2z" /><path fill="#EA4335" d="M12 6c1.5 0 2.9.5 4 1.5l3-3A10 10 0 0 0 2.7 7.1l3.5 2.7C7 7.8 9.3 6 12 6z" /></svg>
  );
}
export function MailIco({ c = '#65103B', s = 22 }: { c?: string; s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
  );
}

/** Bolinha da pessoa: a foto do Google quando houver; senão, a inicial do nome. */
export function Avatar({ foto, nome, s, fundo, cor, fonte }: { foto?: string; nome: string; s: number; fundo: string; cor: string; fonte: number }) {
  const [erro, setErro] = useState(false);
  const base = { width: s, height: s, flex: 'none' as const, borderRadius: 99, overflow: 'hidden' as const };
  if (foto && !erro) {
    return <img src={foto} alt="" referrerPolicy="no-referrer" onError={() => setErro(true)} style={{ ...base, objectFit: 'cover', display: 'block' }} />;
  }
  return <span className="gs" style={{ ...base, background: fundo, color: cor, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: fonte }}>{nome.trim()[0]?.toUpperCase() || 'V'}</span>;
}

/** true em telas de computador (mais largas que o celular). O celular continua com o layout da v6. */
export function useComputador() {
  const q = '(min-width: 861px)';
  const [sim, setSim] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => setSim(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return sim;
}

/** Ícone (traço) de cada assunto, com as cores do cartão. */
export const ICONE_ASSUNTO: Record<number, { d: string; bg: string; cor: string }> = {
  1: { d: 'M3 21h18M5 21V10M9 21V10M15 21V10M19 21V10M2 10l10-6 10 6z', bg: '#F2E3EB', cor: '#65103B' },
  2: { d: 'M12 3v18M5 7h14M5 7l-3 7a4 4 0 0 0 6 0zM19 7l-3 7a4 4 0 0 0 6 0zM8 21h8', bg: '#E3F3E9', cor: '#1F8A4C' },
  3: { d: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14', bg: '#FDE3E5', cor: '#C4121F' },
  4: { d: 'M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.6 0-1-.8-1.4-.8-2.3 0-.9.7-1.6 1.6-1.6H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3zM7.5 11.5h0M10 7.5h0M14.5 7.5h0', bg: '#FFF1C7', cor: '#8a6400' },
  5: { d: 'M3 11 12 4l9 7M5 10v10h14V10M10 20v-5h4v5', bg: '#E6EEF8', cor: '#1E4F8F' },
};
export function IconeAssunto({ n, s = 50, i = 26 }: { n: number; s?: number; i?: number }) {
  const ic = ICONE_ASSUNTO[n] || ICONE_ASSUNTO[1];
  return (
    <span style={{ width: s, height: s, flex: 'none', borderRadius: Math.round(s * 0.32), background: ic.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={i} height={i} viewBox="0 0 24 24" fill="none" stroke={ic.cor} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ic.d} /></svg>
    </span>
  );
}

/** Texto com partes em negrito: os valores trocados nas chaves {x} aparecem em destaque. */
export function ComNegrito({ texto, vars }: { texto: string; vars: Record<string, string | number> }) {
  const partes = texto.split(/(\{\w+\})/g);
  return <>{partes.map((p, i) => { const m = /^\{(\w+)\}$/.exec(p); return m && m[1] in vars ? <strong key={i} style={{ color: '#65103B' }}>{vars[m[1]]}</strong> : <span key={i}>{p}</span>; })}</>;
}
