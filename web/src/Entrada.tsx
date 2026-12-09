// Login e "Falta pouco!" (nome e nacionalidade).
import { useState, type FormEvent } from 'react';
import { ligado, useApp, useT } from './store';
import { entrarCom, salvarNovaSenha } from './supabase';
import { CampoSenha, Requisitos, senhaForte } from './Senha';
import { TX, type Lang } from './textos';
import { capitalizar, listaPaises, nomePais, posBandeira } from './logic';
import { EmailForm } from './EmailForm';
import { temGoogleDireto, useGoogleLogin } from './GoogleBotao';
import { AppleIco, Flag, GoogleIco, Logo, MailIco } from './ui';

export function Login({ avisar, voltar, aviso }: { avisar: (m: string) => void; voltar?: () => void; aviso?: string }) {
  const { lang, setLang, flags } = useApp();
  const tx = TX[lang];
  const t = useT();
  const [email, setEmail] = useState(!!aviso);
  const entrar = (p: 'google' | 'apple') => entrarCom(p).catch(() => avisar(t('erroEntrar')));
  const entrarGoogle = useGoogleLogin(ligado(flags, 'login_google') && temGoogleDireto(), () => avisar(t('erroGoogle')));
  const google = () => (temGoogleDireto() ? entrarGoogle() : entrar('google'));
  const marca = <Logo h={36} size={30} />;

  return (
    <div className="login">
      <div className="login-foto">
        <img src="/login-cafe.jpg" alt={t('fotoLogin')} />
        <span style={{ position: 'absolute', left: 32, bottom: 32, background: '#FEBE10', color: '#65103B', borderRadius: 99, padding: '12px 20px', fontWeight: 800, fontSize: 18, letterSpacing: 0.5, boxShadow: '0 4px 14px rgba(0,0,0,0.25)' }}>{tx.pill}</span>
      </div>
      <div className="login-painel">
        <div role="group" aria-label={t('idioma')} className="login-idioma" style={{ display: 'flex', gap: 4, background: '#FCE7E9', borderRadius: 99, padding: 4 }}>
          {(['pt', 'en', 'es'] as Lang[]).map((l) => (
            <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} style={{ minWidth: 52, height: 38, border: 0, borderRadius: 99, fontSize: 14, fontWeight: 700, background: lang === l ? '#ED1C2A' : 'transparent', color: lang === l ? '#FFFFFF' : '#ED1C2A' }}>{l.toUpperCase()}</button>
          ))}
        </div>
        <div style={{ width: '100%', maxWidth: 480, display: 'flex', flexDirection: 'column', gap: 14, textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 22 }}>
            {voltar ? <button onClick={voltar} aria-label={t('voltarLanding')} style={{ border: 0, background: 'transparent', padding: 0, display: 'inline-flex' }}>{marca}</button> : marca}
          </div>
          <h1 className="login-titulo">{t('loginT1')}<span style={{ color: '#ED1C2A' }}>{t('loginT2')}</span></h1>
          <p style={{ margin: '0 0 14px', fontSize: 19, lineHeight: 1.5, color: '#4A4344' }}>{t('loginSub')}</p>

          {!email ? (
            <>
              {ligado(flags, 'login_google') && (
                <button onClick={google} className="lift" style={{ height: 62, border: 0, borderRadius: 16, background: '#ED1C2A', color: '#FFFFFF', fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, boxShadow: '0 10px 24px rgba(237,28,42,0.25)' }}>
                  <span style={{ width: 34, height: 34, borderRadius: '50%', background: '#FFFFFF', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><GoogleIco /></span>{tx.google}
                </button>
              )}
              {ligado(flags, 'login_apple') && <button onClick={() => entrar('apple')} className="lift" style={{ height: 62, border: 0, borderRadius: 16, background: '#000000', color: '#FFFFFF', fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}><AppleIco c="#FFFFFF" />{tx.apple}</button>}
              <button onClick={() => setEmail(true)} className="lift" style={{ height: 62, border: '2px solid #E2D6DC', borderRadius: 16, background: '#FFFFFF', color: '#65103B', fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}><MailIco c="#65103B" />{t('contEmail')}</button>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, textAlign: 'left' }}>
              <EmailForm inicial={aviso ? 'entrar' : 'criar'} aviso={aviso} />
              <button onClick={() => setEmail(false)} style={{ height: 44, border: 0, background: 'transparent', color: '#65103B', fontSize: 16, fontWeight: 600, textDecoration: 'underline' }}>{t('voltar')}</button>
            </div>
          )}
          <p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.5, color: '#6E6868' }}>{tx.disclaimer}</p>
        </div>
      </div>
    </div>
  );
}

export function Dados({ onPronto }: { onPronto: () => void }) {
  const { lang, perfil, salvarPerfil, modo } = useApp();
  const tx = TX[lang];
  const t = useT();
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
        <span style={{ fontSize: 15, color: '#4A4344' }}>{modo === 'user' ? t('contaCriada') : t('treinoSemCadastro')}</span>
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

/** Quem voltou pelo link de "Esqueci minha senha" cria a senha nova aqui. */
export function NovaSenha({ onPronto }: { onPronto: () => void }) {
  const t = useT();
  const [senha, setSenha] = useState('');
  const [confirma, setConfirma] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const ERROS: Record<string, Parameters<typeof t>[0]> = { igual: 'errSenhaIgual', password: 'errSenha', server: 'errTrocarSenha' };

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setErro('');
    if (!senhaForte(senha)) { setErro(t('errSenha')); return; }
    if (confirma !== senha) { setErro(t('errConfirma')); return; }
    setEnviando(true);
    try { await salvarNovaSenha(senha); onPronto(); }
    catch (err) { setErro(t(ERROS[(err as Error).message] || 'errTrocarSenha')); }
    finally { setEnviando(false); }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '22px 32px', borderBottom: '1px solid #E2E0E0', background: '#FFFFFF' }}><Logo h={30} size={24} /></div>
      <div style={{ flex: 1, display: 'flex', justifyContent: 'center', padding: '40px 16px' }}>
        <form onSubmit={salvar} noValidate style={{ width: '100%', maxWidth: 520, background: '#FFFFFF', borderRadius: 24, padding: 'clamp(22px, 4vw, 40px)', display: 'flex', flexDirection: 'column', gap: 16, boxShadow: '0 10px 40px rgba(101,16,59,0.08)', alignSelf: 'flex-start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h2 style={{ fontSize: 32, lineHeight: 1.15, margin: 0 }}>{t('novaSenhaT')}</h2>
            <p style={{ margin: 0, fontSize: 17, lineHeight: 1.5, color: '#4A4344' }}>{t('novaSenhaSub')}</p>
          </div>
          <CampoSenha id="senha-troca" rotulo={t('novaSenha')} valor={senha} onChange={setSenha} nova cor="#65103B" placeholder={t('senhaPhNova')} />
          <CampoSenha rotulo={t('confirmarSenha')} valor={confirma} onChange={setConfirma} nova cor="#65103B" placeholder={t('confirmarPh')} />
          <Requisitos id="senha-troca-req" senha={senha} confirma={confirma} />
          {erro && <div role="alert" style={{ background: '#FBE7E5', color: '#961B29', borderRadius: 12, padding: '12px 14px', fontSize: 16, fontWeight: 600 }}>{erro}</div>}
          <button className="btn btn-red" type="submit" disabled={enviando} style={{ height: 56, opacity: enviando ? 0.7 : 1 }}>{enviando ? t('umMomento') : t('salvarSenha')}</button>
        </form>
      </div>
    </div>
  );
}
