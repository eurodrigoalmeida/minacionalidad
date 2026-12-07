// Login e "Falta pouco!" (nome e nacionalidade).
import { useState } from 'react';
import { ligado, useApp } from './store';
import { entrarCom } from './supabase';
import { TX, type Lang } from './textos';
import { capitalizar, listaPaises, nomePais, posBandeira } from './logic';
import { EmailForm } from './EmailForm';
import { temGoogleDireto, useGoogleLogin } from './GoogleBotao';
import { AppleIco, Flag, GoogleIco, Logo, MailIco } from './ui';

export function Login({ avisar }: { avisar: (m: string) => void }) {
  const { lang, setLang, entrarVisitante, flags } = useApp();
  const tx = TX[lang];
  const [email, setEmail] = useState(false);
  const entrar = (p: 'google' | 'apple') => entrarCom(p).catch(() => avisar('Não deu para entrar agora. Tente de novo ou use o e-mail.'));
  const entrarGoogle = useGoogleLogin(ligado(flags, 'login_google') && temGoogleDireto(), () => avisar('Não deu para entrar com o Google. Tente de novo ou use o e-mail.'));
  const google = () => (temGoogleDireto() ? entrarGoogle() : entrar('google'));

  return (
    <div className="login">
      <div className="login-foto">
        <img src="/casal.jpg" alt="Casal sorrindo em frente à Sagrada Família, em Barcelona" />
        <span style={{ position: 'absolute', left: 32, top: 28, background: '#FFFFFF', borderRadius: 99, padding: '10px 18px', display: 'flex' }}><Logo h={26} size={21} /></span>
        <span style={{ position: 'absolute', left: 32, bottom: 32, background: '#FEBE10', color: '#65103B', borderRadius: 99, padding: '12px 20px', fontWeight: 800, fontSize: 18, letterSpacing: 0.5, boxShadow: '0 4px 14px rgba(0,0,0,0.25)' }}>{tx.pill}</span>
      </div>
      <div className="login-painel">
        <div style={{ width: '100%', maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div role="group" aria-label="Idioma" style={{ alignSelf: 'flex-end', display: 'flex', gap: 4, background: 'rgba(255,255,255,0.12)', borderRadius: 99, padding: 4 }}>
            {(['pt', 'en', 'es'] as Lang[]).map((l) => (
              <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} style={{ minWidth: 52, height: 38, border: 0, borderRadius: 99, fontSize: 14, fontWeight: 700, background: lang === l ? '#FFFFFF' : 'transparent', color: lang === l ? '#65103B' : '#FFFFFF' }}>{l.toUpperCase()}</button>
            ))}
          </div>
          <h1 style={{ margin: '8px 0 0', fontSize: 'clamp(30px, 4vw, 42px)', lineHeight: 1.1, color: '#FFFFFF' }}>{tx.h1a}<span style={{ color: '#FEBE10' }}>{tx.free}</span>{tx.h1b}</h1>
          <p style={{ margin: '0 0 10px', fontSize: 19, lineHeight: 1.5, color: '#F2E3EB' }}>{tx.sub} <strong style={{ color: '#FFFFFF' }}>{tx.subStrong}</strong></p>

          {!email ? (
            <>
              {ligado(flags, 'login_apple') && <button onClick={() => entrar('apple')} style={{ height: 58, border: 0, borderRadius: 16, background: '#FFFFFF', color: '#000', fontSize: 18, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}><AppleIco />{tx.apple}</button>}
              {ligado(flags, 'login_google') && (<button onClick={google} style={{ height: 58, border: 0, borderRadius: 16, background: '#FFFFFF', color: '#65103B', fontSize: 18, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}><GoogleIco />{tx.google}</button>)}
              <button onClick={() => setEmail(true)} style={{ height: 58, border: '2px solid #FFFFFF', borderRadius: 16, background: 'transparent', color: '#FFFFFF', fontSize: 18, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}><MailIco c="#FFFFFF" />{lang === 'en' ? 'Continue with email' : lang === 'es' ? 'Continuar con e-mail' : 'Continuar com e-mail'}</button>
              <button onClick={entrarVisitante} style={{ height: 46, border: 0, background: 'transparent', color: '#FFFFFF', fontSize: 17, fontWeight: 600, textDecoration: 'underline' }}>{tx.semCadastro}</button>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <EmailForm escuro />
              <button onClick={() => setEmail(false)} style={{ height: 44, border: 0, background: 'transparent', color: '#FFFFFF', fontSize: 16, fontWeight: 600, textDecoration: 'underline' }}>Voltar</button>
            </div>
          )}
          <p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.5, color: '#F2E3EB', textAlign: 'center' }}>{tx.disclaimer}</p>
        </div>
      </div>
    </div>
  );
}

export function Dados({ onPronto }: { onPronto: () => void }) {
  const { lang, perfil, salvarPerfil, modo } = useApp();
  const tx = TX[lang];
  const [nome, setNome] = useState(perfil.nome);
  const [nac, setNac] = useState(perfil.nac);
  const [busca, setBusca] = useState('');
  const paises = listaPaises(lang, busca);
  const ok = nome.trim().length > 1 && !!nac;

  async function salvar() {
    if (!ok) return;
    await salvarPerfil({ nome: nome.trim(), nac });
    onPronto();
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '22px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #E2E0E0', background: '#FFFFFF' }}>
        <Logo h={30} size={24} />
        <span style={{ fontSize: 15, color: '#4A4344' }}>{modo === 'user' ? 'Conta criada' : 'Treino sem cadastro'}</span>
      </div>
      <div style={{ flex: 1, display: 'flex', justifyContent: 'center', padding: '40px 16px' }}>
        <div style={{ width: '100%', maxWidth: 680, background: '#FFFFFF', borderRadius: 24, padding: 'clamp(22px, 4vw, 40px)', display: 'flex', flexDirection: 'column', gap: 22, boxShadow: '0 10px 40px rgba(101,16,59,0.08)' }}>
          <div style={{ display: 'flex', gap: 6 }}><span style={{ flex: 1, height: 6, borderRadius: 99, background: '#ED1C2A' }} /><span style={{ flex: 1, height: 6, borderRadius: 99, background: '#ED1C2A' }} /><span style={{ flex: 1, height: 6, borderRadius: 99, background: '#E2E0E0' }} /></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h2 style={{ fontSize: 36, lineHeight: 1.15 }}>{tx.dTitle}</h2>
            <p style={{ margin: 0, fontSize: 18, lineHeight: 1.5, color: '#4A4344' }}>{tx.dSub}</p>
          </div>
          <label className="rot">{tx.dNome}
            <input className="campo" value={nome} onChange={(e) => setNome(capitalizar(e.target.value))} autoCapitalize="words" autoComplete="given-name" placeholder={tx.dNomePh} style={{ height: 58, fontSize: 19 }} />
          </label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label htmlFor="busca-pais" style={{ fontSize: 17, fontWeight: 700 }}>{tx.dNac}</label>
            {nac ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, background: '#E3F3E9', border: '2px solid #1F8A4C', borderRadius: 14, padding: '12px 14px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 18, fontWeight: 700 }}><Flag pos={posBandeira(nac)} />{nomePais(nac, lang)}</span>
                <button onClick={() => setNac('')} className="btn btn-line" style={{ height: 40, fontSize: 15, padding: '0 14px' }}>{tx.dTrocar}</button>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 56, borderRadius: 14, border: '2px solid #B5B1B1', padding: '0 14px', background: '#FFFFFF' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4A4344" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                  <input id="busca-pais" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder={tx.dBusca} style={{ flex: 1, minWidth: 0, height: '100%', border: 0, outline: 'none', fontSize: 18, background: 'transparent', color: '#65103B' }} />
                </div>
                <div style={{ border: '1px solid #E2E0E0', borderRadius: 16, padding: 6, maxHeight: 340, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 2 }}>
                  {paises.map((p) => (
                    <button key={p.code} onClick={() => { setNac(p.code); setBusca(''); }} style={{ display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', minHeight: 54, padding: '0 12px', border: 0, borderRadius: 12, background: '#FFFFFF', color: '#65103B', fontSize: 17 }}>
                      <Flag pos={posBandeira(p.code)} />{p.nome}
                    </button>
                  ))}
                  {!paises.length && <div style={{ padding: 16, fontSize: 16, color: '#4A4344' }}>{tx.dNada}</div>}
                </div>
              </>
            )}
          </div>
          <button onClick={salvar} disabled={!ok} className="btn" style={{ height: 60, fontSize: 18, background: ok ? '#ED1C2A' : '#E2E0E0', color: ok ? '#FFFFFF' : '#6E6868' }}>{tx.dBotao}</button>
        </div>
      </div>
    </div>
  );
}
