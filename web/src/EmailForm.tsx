// Criar conta ou entrar com e-mail e senha.
import { useState, type FormEvent } from 'react';
import { criarContaEmail, supabase } from './supabase';

const ERROS: Record<string, string> = {
  exists: 'Já existe uma conta com esse e-mail. Toque em "Já tenho conta" para entrar.',
  email: 'Confira o e-mail: parece que falta alguma coisa.',
  password: 'A senha precisa ter pelo menos 8 caracteres.',
  login: 'E-mail ou senha não conferem.',
  server: 'Não conseguimos criar a conta agora. Tente de novo em alguns minutos.',
};

export function EmailForm({ inicial = 'criar', onPronto, escuro = false }: { inicial?: 'criar' | 'entrar'; onPronto?: () => void; escuro?: boolean }) {
  const [aba, setAba] = useState<'criar' | 'entrar'>(inicial);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const txt = escuro ? '#FFFFFF' : '#65103B';
  const sub = escuro ? '#F2E3EB' : '#4A4344';

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro('');
    const em = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { setErro(ERROS.email); return; }
    if (senha.length < 8) { setErro(ERROS.password); return; }
    setEnviando(true);
    try {
      if (aba === 'criar') await criarContaEmail(em, senha);
      else {
        const { error } = await supabase.auth.signInWithPassword({ email: em, password: senha });
        if (error) throw new Error('login');
      }
      onPronto?.();
    } catch (err) {
      setErro(ERROS[(err as Error).message] || ERROS.server);
    } finally { setEnviando(false); }
  }

  return (
    <form onSubmit={enviar} style={{ display: 'flex', flexDirection: 'column', gap: 14 }} noValidate>
      <div role="tablist" style={{ display: 'flex', gap: 6, background: escuro ? 'rgba(255,255,255,0.12)' : '#F0EFEF', borderRadius: 12, padding: 4 }}>
        {(['criar', 'entrar'] as const).map((a) => (
          <button key={a} type="button" role="tab" aria-selected={aba === a} onClick={() => { setAba(a); setErro(''); }}
            style={{ flex: 1, height: 42, border: 0, borderRadius: 9, fontWeight: 700, fontSize: 15, background: aba === a ? '#FFFFFF' : 'transparent', color: aba === a ? '#65103B' : txt }}>
            {a === 'criar' ? 'Criar conta' : 'Já tenho conta'}
          </button>
        ))}
      </div>
      <label className="rot" style={{ color: txt }}>E-mail
        <input className="campo" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" />
      </label>
      <label className="rot" style={{ color: txt }}>Senha
        <span style={{ position: 'relative', display: 'block' }}>
          <input className="campo" type={ver ? 'text' : 'password'} autoComplete={aba === 'criar' ? 'new-password' : 'current-password'} value={senha} onChange={(e) => setSenha(e.target.value)} placeholder={aba === 'criar' ? 'Pelo menos 8 caracteres' : 'Sua senha'} style={{ paddingRight: 84 }} />
          <button type="button" onClick={() => setVer(!ver)} style={{ position: 'absolute', right: 8, top: 8, height: 38, padding: '0 12px', border: 0, borderRadius: 8, background: '#F0EFEF', color: '#65103B', fontWeight: 600, fontSize: 14 }}>{ver ? 'Esconder' : 'Mostrar'}</button>
        </span>
      </label>
      {erro && <div role="alert" style={{ background: '#FBE7E5', color: '#961B29', borderRadius: 12, padding: '12px 14px', fontSize: 16, fontWeight: 600 }}>{erro}</div>}
      <button className="btn btn-red" type="submit" disabled={enviando} style={{ height: 56, opacity: enviando ? 0.7 : 1 }}>
        {enviando ? 'Um momento...' : aba === 'criar' ? 'Criar minha conta' : 'Entrar'}
      </button>
      {aba === 'entrar' && <p style={{ margin: 0, fontSize: 14, color: sub, textAlign: 'center' }}>Esqueceu a senha? Em breve você poderá trocar por aqui.</p>}
    </form>
  );
}
