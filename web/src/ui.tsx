// Marca e peças pequenas reutilizadas pelas telas.
import { useState, type ReactNode } from 'react';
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
