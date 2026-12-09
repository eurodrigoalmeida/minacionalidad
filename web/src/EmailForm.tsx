// Criar conta ou entrar com e-mail e senha (com confirmação de senha, requisitos ao vivo e "Esqueci minha senha").
import { useState, type FormEvent } from 'react';
import { criarContaEmail, pedirTrocaSenha, supabase } from './supabase';
import { ligado, useApp, useT } from './store';
import { CampoSenha, Requisitos, senhaForte } from './Senha';
import type { Chave } from './i18n';

const ERROS: Record<string, Chave> = { exists: 'errExiste', email: 'errEmail', password: 'errSenha', login: 'errLogin', server: 'errServidor' };
const emailValido = (em: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em);

const Aviso = ({ children, ok }: { children: string; ok?: boolean }) => (
  <div role={ok ? 'status' : 'alert'} style={{ background: ok ? '#E5F5EA' : '#FBE7E5', color: ok ? '#1E5C33' : '#961B29', borderRadius: 12, padding: '12px 14px', fontSize: 16, fontWeight: 600, lineHeight: 1.45 }}>{children}</div>
);

export function EmailForm({ inicial = 'criar', onPronto, escuro = false, aviso = '' }: { inicial?: 'criar' | 'entrar'; onPronto?: () => void; escuro?: boolean; aviso?: string }) {
  const t = useT();
  const { flags } = useApp();
  const [aba, setAba] = useState<'criar' | 'entrar' | 'esqueci'>(inicial);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirma, setConfirma] = useState('');
  const [erro, setErro] = useState(aviso);
  const [enviado, setEnviado] = useState('');
  const [enviando, setEnviando] = useState(false);
  const txt = escuro ? '#FFFFFF' : '#65103B';
  const sub = escuro ? '#F2E3EB' : '#4A4344';
  const podeRecuperar = ligado(flags, 'recuperar_senha');

  function trocarAba(a: typeof aba) { setAba(a); setErro(''); setEnviado(''); setConfirma(''); }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro('');
    const em = email.trim().toLowerCase();
    if (!emailValido(em)) { setErro(t(ERROS.email)); return; }
    if (aba === 'esqueci') {
      setEnviando(true);
      try { await pedirTrocaSenha(em); setEnviado(t('recEnviado', { email: em })); }
      catch { setErro(t('errRecEnviar')); }
      finally { setEnviando(false); }
      return;
    }
    if (aba === 'criar') {
      if (!senhaForte(senha)) { setErro(t('errSenha')); return; }
      if (confirma !== senha) { setErro(t('errConfirma')); return; }
    } else if (!senha) { setErro(t('errLogin')); return; }
    setEnviando(true);
    try {
      if (aba === 'criar') await criarContaEmail(em, senha);
      else {
        const { error } = await supabase.auth.signInWithPassword({ email: em, password: senha });
        if (error) throw new Error('login');
      }
      onPronto?.();
    } catch (err) {
      setErro(t(ERROS[(err as Error).message] || ERROS.server));
    } finally { setEnviando(false); }
  }

  const campoEmail = (
    <label className="rot" style={{ color: txt }}>{t('email')}
      <input className="campo" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('emailPh')} />
    </label>
  );
  const linkBtn = { border: 0, background: 'transparent', color: txt, fontSize: 15, fontWeight: 600, textDecoration: 'underline', padding: '6px 0' } as const;

  if (aba === 'esqueci') {
    return (
      <form onSubmit={enviar} style={{ display: 'flex', flexDirection: 'column', gap: 14 }} noValidate>
        <h2 style={{ margin: 0, fontSize: 22, color: txt }}>{t('recTitulo')}</h2>
        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5, color: sub }}>{t('recTexto')}</p>
        {campoEmail}
        {erro && <Aviso>{erro}</Aviso>}
        {enviado && <Aviso ok>{enviado}</Aviso>}
        {!enviado && (
          <button className="btn btn-red" type="submit" disabled={enviando} style={{ height: 56, opacity: enviando ? 0.7 : 1 }}>
            {enviando ? t('umMomento') : t('recEnviar')}
          </button>
        )}
        <button type="button" onClick={() => trocarAba('entrar')} style={linkBtn}>{t('recVoltar')}</button>
      </form>
    );
  }

  return (
    <form onSubmit={enviar} style={{ display: 'flex', flexDirection: 'column', gap: 14 }} noValidate>
      <div role="tablist" style={{ display: 'flex', gap: 6, background: escuro ? 'rgba(255,255,255,0.12)' : '#F0EFEF', borderRadius: 12, padding: 4 }}>
        {(['criar', 'entrar'] as const).map((a) => (
          <button key={a} type="button" role="tab" aria-selected={aba === a} onClick={() => trocarAba(a)}
            style={{ flex: 1, height: 42, border: 0, borderRadius: 9, fontWeight: 700, fontSize: 15, background: aba === a ? '#FFFFFF' : 'transparent', color: aba === a ? '#65103B' : txt }}>
            {a === 'criar' ? t('criarConta') : t('jaTenhoConta')}
          </button>
        ))}
      </div>
      {campoEmail}
      <CampoSenha key={aba} id={aba === 'criar' ? 'senha-nova' : undefined} rotulo={t('senha')} valor={senha} onChange={setSenha} nova={aba === 'criar'} cor={txt}
        placeholder={aba === 'criar' ? t('senhaPhNova') : t('senhaPh')} />
      {aba === 'criar' && (
        <>
          <CampoSenha rotulo={t('confirmarSenha')} valor={confirma} onChange={setConfirma} nova cor={txt} placeholder={t('confirmarPh')} />
          <Requisitos id="senha-nova-req" senha={senha} confirma={confirma} escuro={escuro} />
        </>
      )}
      {erro && <Aviso>{erro}</Aviso>}
      <button className="btn btn-red" type="submit" disabled={enviando} style={{ height: 56, opacity: enviando ? 0.7 : 1 }}>
        {enviando ? t('umMomento') : aba === 'criar' ? t('criarMinhaConta') : t('entrar')}
      </button>
      {aba === 'entrar' && (podeRecuperar
        ? <button type="button" onClick={() => trocarAba('esqueci')} style={{ ...linkBtn, alignSelf: 'center' }}>{t('esqueciSenha')}</button>
        : <p style={{ margin: 0, fontSize: 14, color: sub, textAlign: 'center' }}>{t('esqueceu')}</p>)}
    </form>
  );
}
