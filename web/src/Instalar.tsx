// Convite para pôr o site na tela de início do celular.
// Android (Chrome, Samsung, Edge): usa o botão nativo de instalar do navegador.
// iPhone/iPad: o Safari não tem botão nativo, então mostramos o passo a passo.
// Dentro do Instagram/Facebook não dá para instalar: pedimos para abrir no navegador.
import { useEffect, useState, type ReactNode } from 'react';
import type { Lang } from './textos';
import { Icone } from './ui';

const CHAVE_ADIADO = 'minac.instalar.adiado';
const CHAVE_INSTALADO = 'minac.instalar.feito';
const INTERVALO_DIAS = 5;
const ESPERA_MS = 6000;

type PromptEvento = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

// O navegador avisa que dá para instalar logo ao abrir a página: guardamos o aviso desde já.
let promptGuardado: PromptEvento | null = null;
const ouvintes = new Set<() => void>();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    promptGuardado = e as PromptEvento;
    ouvintes.forEach((f) => f());
  });
  window.addEventListener('appinstalled', () => {
    promptGuardado = null;
    gravar(CHAVE_INSTALADO, '1');
    ouvintes.forEach((f) => f());
  });
}

function ler(k: string) { try { return localStorage.getItem(k); } catch { return null; } }
function gravar(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* */ } }

type Tipo = 'android' | 'ios' | 'appinterno' | 'outro';
function detectar(): Tipo {
  const ua = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (/Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|musical_ly|Bytedance/i.test(ua)) return 'appinterno';
  if (ios) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'outro';
}
const ehIos = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function jaInstalado() {
  try {
    if (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches) return true;
    if ((navigator as Navigator & { standalone?: boolean }).standalone) return true;
  } catch { /* */ }
  return false;
}
const ehCelular = () => {
  try { return window.matchMedia('(pointer: coarse)').matches && window.matchMedia('(max-width: 860px)').matches; } catch { return false; }
};
function adiadoAinda() {
  const v = Number(ler(CHAVE_ADIADO) || 0);
  return v > 0 && Date.now() - v < INTERVALO_DIAS * 86400000;
}

const TXT: Record<Lang, Record<string, string>> = {
  pt: {
    titulo: 'Coloque a Mi Nacionalidad na tela de início',
    sub: 'Abra com um toque, como um app, e treine um pouquinho todo dia. É grátis e não ocupa espaço.',
    botao: 'Adicionar à tela de início', depois: 'Agora não',
    ios1: 'Toque no botão Compartilhar', ios1b: 'Se não aparecer, toque antes em ··· na barra do Safari.',
    ios2: 'Role e toque em "Adicionar à Tela de Início"', ios3: 'Toque em "Adicionar" no canto de cima',
    and1: 'Toque no menu ⋮ do navegador', and2: 'Toque em "Adicionar à tela inicial" ou "Instalar app"', and3: 'Confirme em "Adicionar"',
    int1: 'Você está dentro do Instagram ou Facebook, e por aqui não dá para adicionar.',
    int2: 'Toque em ··· ou ⋮ no canto de cima', int3: 'Escolha "Abrir no navegador" (Safari ou Chrome)', int4: 'Lá, entre e aparece a opção de adicionar',
    entendi: 'Entendi', compartilhar: 'Compartilhar',
  },
  es: {
    titulo: 'Añade Mi Nacionalidad a tu pantalla de inicio',
    sub: 'Ábrela con un toque, como una app, y entrena un poquito cada día. Es gratis y no ocupa espacio.',
    botao: 'Añadir a pantalla de inicio', depois: 'Ahora no',
    ios1: 'Toca el botón Compartir', ios1b: 'Si no aparece, toca antes ··· en la barra de Safari.',
    ios2: 'Desliza y toca "Añadir a pantalla de inicio"', ios3: 'Toca "Añadir" arriba a la derecha',
    and1: 'Toca el menú ⋮ del navegador', and2: 'Toca "Añadir a pantalla de inicio" o "Instalar app"', and3: 'Confirma en "Añadir"',
    int1: 'Estás dentro de Instagram o Facebook, y desde aquí no se puede añadir.',
    int2: 'Toca ··· o ⋮ arriba', int3: 'Elige "Abrir en el navegador" (Safari o Chrome)', int4: 'Allí, entra y verás la opción de añadir',
    entendi: 'Entendido', compartilhar: 'Compartir',
  },
  en: {
    titulo: 'Add Mi Nacionalidad to your home screen',
    sub: 'Open it with one tap, like an app, and practise a little every day. It is free and takes no space.',
    botao: 'Add to home screen', depois: 'Not now',
    ios1: 'Tap the Share button', ios1b: 'If you cannot see it, tap ··· in the Safari bar first.',
    ios2: 'Scroll and tap "Add to Home Screen"', ios3: 'Tap "Add" at the top',
    and1: 'Tap the browser menu ⋮', and2: 'Tap "Add to home screen" or "Install app"', and3: 'Confirm with "Add"',
    int1: 'You are inside Instagram or Facebook, and it cannot be added from here.',
    int2: 'Tap ··· or ⋮ at the top', int3: 'Choose "Open in browser" (Safari or Chrome)', int4: 'Sign in there and the option will show up',
    entendi: 'Got it', compartilhar: 'Share',
  },
};

const IcoCompartilhar = ({ rotulo }: { rotulo: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#007AFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label={rotulo} style={{ verticalAlign: '-3px', margin: '0 2px' }}>
    <path d="M12 3v12M8 7l4-4 4 4" /><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
  </svg>
);

function Passo({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li style={{ display: 'flex', gap: 12, alignItems: 'flex-start', fontSize: 16, lineHeight: 1.4, color: '#2A1A22' }}>
      <span style={{ flex: 'none', width: 28, height: 28, borderRadius: 99, background: '#65103B', color: '#FFFFFF', fontWeight: 800, fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{n}</span>
      <span style={{ paddingTop: 3 }}>{children}</span>
    </li>
  );
}

/**
 * Aparece sozinho no celular, alguns segundos depois de a pessoa chegar ao início,
 * quando ela ainda não instalou e não pediu "agora não" nos últimos dias.
 * `ativo` = pode aparecer agora (chave do painel ligada, tela de início, sem o guia aberto).
 */
export function ConviteInstalar({ ativo, lang }: { ativo: boolean; lang: Lang }) {
  const [aberto, setAberto] = useState(false);
  const [, forcar] = useState(0);
  const [tipo] = useState<Tipo>(() => (typeof navigator === 'undefined' ? 'outro' : detectar()));

  useEffect(() => { const f = () => forcar((x) => x + 1); ouvintes.add(f); return () => { ouvintes.delete(f); }; }, []);

  useEffect(() => {
    if (!ativo || aberto) return;
    if (!ehCelular() || jaInstalado() || ler(CHAVE_INSTALADO) === '1' || adiadoAinda()) return;
    const id = window.setTimeout(() => {
      // Só convida quando há como instalar: botão nativo (Android), passo a passo (iPhone)
      // ou "abra no navegador" (dentro do Instagram/Facebook). No Firefox do Android (sem botão nativo) vai o passo a passo.
      // No Chrome/Samsung do Android, sem o aviso do navegador quase sempre é porque já instalou: não insiste.
      if (tipo === 'outro' && !promptGuardado) return;
      if (tipo === 'android' && !promptGuardado && !/Firefox|FxiOS/i.test(navigator.userAgent)) return;
      setAberto(true);
    }, ESPERA_MS);
    return () => window.clearTimeout(id);
  }, [ativo, aberto, tipo]);

  // Se o guia abrir ou a pessoa sair do início, o convite sai junto (sem contar como "agora não").
  useEffect(() => { if (!ativo) setAberto(false); }, [ativo]);

  if (!aberto) return null;
  const t = TXT[lang] || TXT.pt;
  const adiar = () => { gravar(CHAVE_ADIADO, String(Date.now())); setAberto(false); };
  const instalar = async () => {
    const p = promptGuardado;
    if (!p) return;
    promptGuardado = null;
    try {
      await p.prompt();
      const r = await p.userChoice;
      if (r.outcome === 'accepted') gravar(CHAVE_INSTALADO, '1'); else gravar(CHAVE_ADIADO, String(Date.now()));
    } catch { gravar(CHAVE_ADIADO, String(Date.now())); }
    setAberto(false);
  };

  const nativo = !!promptGuardado && tipo !== 'ios' && tipo !== 'appinterno';
  const ios = tipo === 'ios' || (tipo === 'outro' && ehIos());
  return (
    <div className="folha-fundo" onClick={adiar} style={{ zIndex: 45 }}>
      <div className="folha" role="dialog" aria-modal="true" aria-labelledby="instalar-titulo" data-instalar={nativo ? 'nativo' : tipo} onClick={(e) => e.stopPropagation()} style={{ gap: 14, padding: '12px 20px calc(22px + env(safe-area-inset-bottom))' }}>
        <span aria-hidden style={{ width: 40, height: 5, borderRadius: 99, background: '#E2E0E0', alignSelf: 'center' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 4 }}>
          <span style={{ flex: 'none', borderRadius: 14, boxShadow: '0 4px 14px rgba(101,16,59,.18)', display: 'flex' }}><Icone s={60} /></span>
          <h2 id="instalar-titulo" style={{ margin: 0, fontSize: 20, lineHeight: 1.25, color: '#65103B', fontWeight: 800 }}>{t.titulo}</h2>
        </div>
        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.45, color: '#4A3A42' }}>{tipo === 'appinterno' ? t.int1 : t.sub}</p>
        {!nativo && (
          <ol style={{ listStyle: 'none', margin: 0, padding: '14px', background: '#FFFFFF', borderRadius: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {tipo === 'appinterno' ? (<>
              <Passo n={1}>{t.int2}</Passo><Passo n={2}>{t.int3}</Passo><Passo n={3}>{t.int4}</Passo>
            </>) : ios ? (<>
              <Passo n={1}>{t.ios1} <IcoCompartilhar rotulo={t.compartilhar} /><span style={{ display: 'block', fontSize: 14, color: '#7A6A72', marginTop: 2 }}>{t.ios1b}</span></Passo>
              <Passo n={2}>{t.ios2}</Passo><Passo n={3}>{t.ios3}</Passo>
            </>) : (<>
              <Passo n={1}>{t.and1}</Passo><Passo n={2}>{t.and2}</Passo><Passo n={3}>{t.and3}</Passo>
            </>)}
          </ol>
        )}
        {nativo
          ? <button className="btn btn-red" onClick={instalar} style={{ width: '100%' }}>{t.botao}</button>
          : <button className="btn btn-red" onClick={adiar} style={{ width: '100%' }}>{t.entendi}</button>}
        <button className="btn btn-line" onClick={adiar} style={{ width: '100%' }}>{t.depois}</button>
      </div>
    </div>
  );
}
