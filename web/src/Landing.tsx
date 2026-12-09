// Página inicial para quem ainda não entrou (minacionalidad.es): apresenta o app e leva ao login.
import type { ReactNode } from 'react';
import { useApp, useT } from './store';
import { TX, type Lang } from './textos';
import { BY, EXP, L, NOTA_PASSA } from './logic';
import { Logo } from './ui';

// Pergunta de exemplo da landing: "¿Cuántas comunidades autónomas hay en España?"
const EXEMPLO = 1027;

function Icone({ d }: { d: string }) {
  return (
    <span style={{ width: 54, height: 54, borderRadius: 16, background: '#FDE3E5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ED1C2A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
    </span>
  );
}

function Cartao({ d, titulo, texto }: { d: string; titulo: string; texto: string }) {
  return (
    <div style={{ background: '#FFFFFF', borderRadius: 24, padding: 26, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Icone d={d} />
      <span className="gs" style={{ fontSize: 21, fontWeight: 700, lineHeight: 1.25 }}>{titulo}</span>
      <span style={{ fontSize: 16, color: '#4A4344', lineHeight: 1.55 }}>{texto}</span>
    </div>
  );
}

function Passo({ n, titulo, texto }: { n: number; titulo: string; texto: string }) {
  return (
    <div style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <span className="gs" style={{ fontSize: 56, fontWeight: 700, lineHeight: 1, color: '#FEBE10' }}>{n}</span>
      <span style={{ fontSize: 22, fontWeight: 700 }}>{titulo}</span>
      <span style={{ fontSize: 17, lineHeight: 1.5, color: '#FFE3E5' }}>{texto}</span>
    </div>
  );
}

function Numero({ n, rotulo }: { n: ReactNode; rotulo: string }) {
  return (
    <span>
      <span className="gs" style={{ display: 'block', fontSize: 34, fontWeight: 700, color: '#ED1C2A' }}>{n}</span>
      <span style={{ fontSize: 15, color: '#4A4344' }}>{rotulo}</span>
    </span>
  );
}

export function Landing({ entrar }: { entrar: () => void }) {
  const { lang, setLang } = useApp();
  const t = useT();
  const tx = TX[lang];
  const q = BY[EXEMPLO];
  const exp = EXP[lang][String(EXEMPLO)];
  const idiomas = (
    <span role="group" aria-label={t('idioma')} style={{ display: 'flex', gap: 2, background: '#FCE7E9', borderRadius: 99, padding: 3 }}>
      {(['pt', 'en', 'es'] as Lang[]).map((l) => (
        <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} style={{ minWidth: 44, height: 34, border: 0, borderRadius: 99, fontSize: 13, fontWeight: 700, background: lang === l ? '#ED1C2A' : 'transparent', color: lang === l ? '#FFFFFF' : '#ED1C2A' }}>{l.toUpperCase()}</button>
      ))}
    </span>
  );
  const botaoPrincipal = { height: 64, padding: '0 34px', border: 0, borderRadius: 18, background: '#ED1C2A', color: '#FFFFFF', fontSize: 20, fontWeight: 800, boxShadow: '0 10px 26px rgba(237,28,42,0.32)' } as const;

  return (
    <div className="lp">
      <header className="lp-topo">
        <div className="lp-dentro" style={{ height: 76, display: 'flex', alignItems: 'center', gap: 20 }}>
          <span style={{ flex: 'none' }}><Logo h={30} size={24} /></span>
          <nav aria-label={t('lSecoes')} className="lp-nav"><a href="#lp-app">{t('lNav1')}</a><a href="#lp-como">{t('lNav2')}</a></nav>
          <span style={{ flex: 1 }} className="lp-espaco" />
          <span className="lp-so-pc">{idiomas}</span>
          <button className="lift" onClick={entrar} style={{ height: 46, padding: '0 22px', border: '2px solid #65103B', borderRadius: 99, background: '#FFFFFF', color: '#65103B', fontSize: 16, fontWeight: 700, flex: 'none' }}>{t('lEntrar')}</button>
          <button className="lift lp-so-pc" onClick={entrar} style={{ height: 46, padding: '0 22px', border: 0, borderRadius: 99, background: '#ED1C2A', color: '#FFFFFF', fontSize: 16, fontWeight: 700, flex: 'none' }}>{t('lComecar')}</button>
        </div>
      </header>

      <section className="lp-dentro" style={{ padding: '56px 32px 64px', display: 'flex', flexWrap: 'wrap', gap: 48, alignItems: 'center' }}>
        <div style={{ flex: '1.1 1 420px', display: 'flex', flexDirection: 'column', gap: 22 }}>
          <span className="lp-so-cel" style={{ alignSelf: 'flex-end' }}>{idiomas}</span>
          <span style={{ alignSelf: 'flex-start', background: '#FEBE10', color: '#65103B', borderRadius: 99, padding: '8px 16px', fontWeight: 800, fontSize: 15, letterSpacing: 0.5 }}>{tx.pill}</span>
          <h1 className="lp-h1">{t('lH1a')}<span style={{ color: '#ED1C2A' }}>{t('lH1b')}</span>{t('lH1c')}</h1>
          <p style={{ margin: 0, fontSize: 21, lineHeight: 1.55, color: '#4A4344', maxWidth: 560 }}>{t('lSub')}</p>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <button className="lift" onClick={entrar} style={botaoPrincipal}>{t('lCta')}</button>
            <button className="lift" onClick={entrar} style={{ height: 64, padding: '0 28px', border: '2px solid #65103B', borderRadius: 18, background: '#FFFFFF', color: '#65103B', fontSize: 18, fontWeight: 700 }}>{t('jaTenhoConta')}</button>
          </div>
          <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap', marginTop: 6 }}>
            <Numero n={300} rotulo={t('lN1')} />
            <Numero n={25} rotulo={t('lN2')} />
            <Numero n={NOTA_PASSA} rotulo={t('lN3')} />
          </div>
        </div>
        <div className="lp-foto">
          <div style={{ position: 'absolute', right: 0, top: 30, width: '86%', height: '86%', background: '#ED1C2A', borderRadius: 40 }} />
          <img src="/landing.jpg" alt={t('fotoLanding')} style={{ position: 'absolute', left: 0, top: 0, width: '86%', height: '88%', objectFit: 'cover', objectPosition: '28% 45%', borderRadius: 40, display: 'block' }} />
          <div className="lp-selo" style={{ position: 'absolute', left: -24, bottom: 6, background: '#FFFFFF', borderRadius: 22, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14, boxShadow: '0 14px 34px rgba(101,16,59,0.18)' }}>
            <span className="gs" style={{ width: 64, height: 64, borderRadius: 99, border: '7px solid #FEBE10', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 24, boxSizing: 'border-box' }}>21</span>
            <span><span style={{ display: 'block', fontWeight: 800, fontSize: 17 }}>{t('lNota')}</span><span style={{ fontSize: 14, color: '#4A4344' }}>{t('lNotaSub')}</span></span>
          </div>
        </div>
      </section>

      <section id="lp-app" className="lp-dentro" style={{ padding: '8px 32px 72px', display: 'flex', flexDirection: 'column', gap: 26 }}>
        <h2 className="lp-h2">{t('lTudo')}</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 18 }}>
          <Cartao d="M4 5h16v11H8l-4 4zM8 9h8M8 12h5" titulo={t('lC1t')} texto={t('lC1s')} />
          <Cartao d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2" titulo={t('lC2t')} texto={t('lC2s')} />
          <Cartao d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" titulo={t('lC3t')} texto={t('lC3s')} />
          <Cartao d="M4 20V10M10 20V4M16 20v-7M22 20H2" titulo={t('lC4t')} texto={t('lC4s')} />
        </div>
      </section>

      <section id="lp-como" style={{ background: '#ED1C2A', color: '#FFFFFF' }}>
        <div className="lp-dentro" style={{ padding: '64px 32px', display: 'flex', flexDirection: 'column', gap: 34 }}>
          <h2 className="lp-h2" style={{ color: '#FFFFFF' }}>{t('lComo')}</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 36 }}>
            <Passo n={1} titulo={t('lP1t')} texto={t('lP1s')} />
            <Passo n={2} titulo={t('lP2t')} texto={t('lP2s')} />
            <Passo n={3} titulo={t('lP3t')} texto={t('lP3s')} />
          </div>
          <button className="lift" onClick={entrar} style={{ alignSelf: 'flex-start', height: 62, padding: '0 32px', border: 0, borderRadius: 18, background: '#FFFFFF', color: '#ED1C2A', fontSize: 19, fontWeight: 800 }}>{t('lCriar')}</button>
        </div>
      </section>

      <section className="lp-dentro" style={{ padding: '72px 32px', display: 'flex', flexWrap: 'wrap', gap: 40, alignItems: 'center' }}>
        <div style={{ flex: '1 1 380px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 className="lp-h2">{t('lDisp')}</h2>
          <p style={{ margin: 0, fontSize: 18, lineHeight: 1.6, color: '#4A4344' }}>{t('lDispS1')}</p>
          <p style={{ margin: 0, fontSize: 18, lineHeight: 1.6, color: '#4A4344' }}>{t('lDispS2')}</p>
        </div>
        {q && (
          <div style={{ flex: '1 1 380px', background: '#65103B', color: '#FFFFFF', borderRadius: 28, padding: 30, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span style={{ fontSize: 15, color: '#E7C9D8', textTransform: 'uppercase' }}>{t('perguntaDia')}</span>
            <span lang="es" className="gs" style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.3 }}>{q[1]}</span>
            <span lang="es" style={{ background: '#FFFFFF', color: '#65103B', borderRadius: 14, padding: '14px 16px', fontSize: 17, fontWeight: 600 }}>{L[q[3]]} · {q[2][q[3]]}</span>
            {exp?.p && <span style={{ fontSize: 15, color: '#F2E3EB', lineHeight: 1.5 }}>{t('lPorQue')}{exp.p}</span>}
          </div>
        )}
      </section>

      <footer style={{ borderTop: '1px solid #EDE6E9', background: '#FFFFFF' }}>
        <div className="lp-dentro" style={{ padding: '28px 32px', display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'center', justifyContent: 'space-between', fontSize: 14, color: '#4A4344' }}>
          <span style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span>{tx.disclaimer}</span>
            <span style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px' }}>
              <a href={`/privacidad?lang=${lang}`} style={{ color: '#4A4344' }}>{t('privacidade')}</a>
              <a href={`/terminos?lang=${lang}`} style={{ color: '#4A4344' }}>{t('termos')}</a>
              <a href={`/soporte?lang=${lang}`} style={{ color: '#4A4344' }}>{t('suporte')}</a>
              <a href={`/eliminar-cuenta?lang=${lang}`} style={{ color: '#4A4344' }}>{t('excluirContaLink')}</a>
            </span>
          </span>
          <button onClick={entrar} style={{ ...botaoPrincipal, height: 48, fontSize: 16, padding: '0 22px', boxShadow: 'none' }}>{t('lComecar')}</button>
        </div>
      </footer>
    </div>
  );
}
