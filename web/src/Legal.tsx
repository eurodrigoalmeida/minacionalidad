// Páginas públicas (sem login) pedidas pelas lojas: privacidade, termos, suporte e exclusão de conta.
// Abrem por endereço próprio (minacionalidad.es/privacidad etc.), fora da navegação do app.
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useApp } from './store';
import type { Lang } from './textos';
import { CONTATO, EMPRESA, LEGAL, ROTAS, type PaginaLegal } from './legal';
import { Bandeira, NomeMarca } from './ui';
import { supabase } from './supabase';

const VINHO = '#65103B';
const CINZA = '#4A4344';
const IDIOMAS: [Lang, string][] = [['es', 'Español'], ['pt', 'Português'], ['en', 'English']];

function langDaUrl(): Lang | null {
  const l = new URLSearchParams(window.location.search).get('lang');
  return l === 'pt' || l === 'en' || l === 'es' ? l : null;
}

/** Troca {email} pelo e-mail de contato (com link), o endereço da página de exclusão e endereços https:// por links. */
function Texto({ t }: { t: string }) {
  const partes = t.split(/(\{email\}|minacionalidad\.es\/eliminar-cuenta|https:\/\/\S+)/);
  return <>{partes.map((p, i) => {
    if (p === '{email}') return <a key={i} href={`mailto:${CONTATO}`}>{CONTATO}</a>;
    if (p.startsWith('https://')) return <a key={i} href={p} target="_blank" rel="noopener noreferrer" style={{ wordBreak: 'break-all' }}>{p}</a>;
    if (p === 'minacionalidad.es/eliminar-cuenta') return <a key={i} href="/eliminar-cuenta">{p}</a>;
    return p;
  })}</>;
}

function Paragrafos({ p }: { p: string[] }) {
  const blocos: ReactNode[] = [];
  let lista: string[] = [];
  const fecharLista = () => {
    if (lista.length) blocos.push(<ul key={blocos.length} style={{ margin: 0, paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 6 }}>{lista.map((x, i) => <li key={i}><Texto t={x} /></li>)}</ul>);
    lista = [];
  };
  for (const x of p) {
    if (x.startsWith('- ')) { lista.push(x.slice(2)); continue; }
    fecharLista();
    blocos.push(<p key={blocos.length} style={{ margin: 0 }}><Texto t={x} /></p>);
  }
  fecharLista();
  return <>{blocos}</>;
}

function FormExclusao({ lang }: { lang: Lang }) {
  const ui = LEGAL[lang].ui;
  const app = useApp();
  const [email, setEmail] = useState(app.email || '');
  const [motivo, setMotivo] = useState('');
  const [isca, setIsca] = useState('');
  const [estado, setEstado] = useState<'' | 'enviando' | 'ok' | 'erroEmail' | 'erro'>('');
  useEffect(() => { if (app.email && !email) setEmail(app.email); }, [app.email, email]);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (isca) { setEstado('ok'); return; } // campo invisível preenchido: robô
    const limpo = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(limpo)) { setEstado('erroEmail'); return; }
    setEstado('enviando');
    const { error } = await supabase.rpc('pedir_exclusao', { p_email: limpo, p_motivo: motivo.trim() || null, p_idioma: lang });
    if (!error) setEstado('ok');
    else setEstado(error.code === '22023' ? 'erroEmail' : 'erro');
  };

  if (estado === 'ok') {
    return (
      <div role="status" style={{ background: '#E6F4EC', borderRadius: 18, padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
        <span style={{ fontSize: 17, fontWeight: 600, color: '#1F5F3A' }}>{ui.formOk}</span>
        <button className="btn btn-line" style={{ height: 44 }} onClick={() => { setEstado(''); setMotivo(''); }}>{ui.formNovo}</button>
      </div>
    );
  }
  return (
    <form onSubmit={enviar} style={{ background: '#FFFFFF', border: '1px solid #EDE6E9', borderRadius: 20, padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <h2 className="gs" style={{ margin: 0, fontSize: 22, color: VINHO }}>{ui.formTitulo}</h2>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 15 }}>{ui.formEmail}
        <input className="campo" type="email" required autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); if (estado) setEstado(''); }} />
      </label>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 15 }}>{ui.formMotivo}
        <span style={{ fontWeight: 400, fontSize: 14, color: CINZA }}>{ui.formMotivoDica}</span>
        <textarea className="campo" rows={3} maxLength={1000} value={motivo} onChange={(e) => setMotivo(e.target.value)} style={{ height: 'auto', padding: 12, resize: 'vertical', fontFamily: 'inherit' }} />
      </label>
      <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={isca} onChange={(e) => setIsca(e.target.value)} name="site" style={{ position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 }} />
      {(estado === 'erroEmail' || estado === 'erro') && (
        <span role="alert" style={{ color: '#961B29', fontWeight: 600, fontSize: 15 }}><Texto t={estado === 'erroEmail' ? ui.formErroEmail : ui.formErro} /></span>
      )}
      <button type="submit" className="btn btn-red" disabled={estado === 'enviando'} style={{ alignSelf: 'flex-start' }}>{estado === 'enviando' ? ui.formEnviando : ui.formEnviar}</button>
    </form>
  );
}

export function Legal({ pagina }: { pagina: PaginaLegal }) {
  const app = useApp();
  const [lang, setLang] = useState<Lang>(() => langDaUrl() || app.lang);
  const tx = LEGAL[lang];
  const pg = tx[pagina];
  const ui = tx.ui;

  // Depois do efeito do store (que põe o título do app), para o título da aba ser o da página
  useEffect(() => {
    const id = window.setTimeout(() => {
      document.title = `${pg.titulo} · Mi Nacionalidad`;
      document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
    }, 0);
    return () => window.clearTimeout(id);
  }, [pg.titulo, lang, app.lang]);

  const trocar = (l: Lang) => {
    setLang(l);
    const u = new URL(window.location.href);
    u.searchParams.set('lang', l);
    window.history.replaceState(null, '', u.pathname + u.search);
  };
  const link = (k: PaginaLegal) => `${ROTAS[k][0]}?lang=${lang}`;
  const nav: [PaginaLegal, string][] = [['privacidad', ui.navPriv], ['terminos', ui.navTermos], ['soporte', ui.navSuporte], ['eliminar', ui.navExcluir]];

  return (
    <div style={{ minHeight: '100vh', background: '#FAF7F8', color: VINHO, display: 'flex', flexDirection: 'column' }}>
      <header style={{ background: '#FFFFFF', borderBottom: '1px solid #EDE6E9' }}>
        <div style={{ maxWidth: 860, margin: '0 auto', padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <a href="/" aria-label={ui.abrirApp} style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}><Bandeira h={26} /><NomeMarca size={20} /></a>
          <span style={{ flex: 1 }} />
          <span role="group" aria-label={ui.idioma} style={{ display: 'flex', gap: 6 }}>
            {IDIOMAS.map(([l, n]) => (
              <button key={l} lang={l} onClick={() => trocar(l)} aria-pressed={lang === l}
                style={{ height: 36, padding: '0 12px', borderRadius: 10, fontWeight: 700, fontSize: 14, border: `1px solid ${lang === l ? '#ED1C2A' : '#D9D2D5'}`, background: lang === l ? '#ED1C2A' : '#FFFFFF', color: lang === l ? '#FFFFFF' : VINHO }}>{n}</button>
            ))}
          </span>
        </div>
        <nav style={{ maxWidth: 860, margin: '0 auto', padding: '0 20px 12px', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {nav.map(([k, n]) => (
            <a key={k} href={link(k)} aria-current={k === pagina ? 'page' : undefined}
              style={{ padding: '8px 14px', borderRadius: 99, fontSize: 15, fontWeight: 600, textDecoration: 'none', background: k === pagina ? '#F2E3EB' : 'transparent', color: VINHO }}>{n}</a>
          ))}
        </nav>
      </header>

      <main style={{ flex: 1, width: '100%', maxWidth: 860, margin: '0 auto', padding: '32px 20px 48px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 22, fontSize: 17, lineHeight: 1.6, color: '#2E2A2B' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h1 className="gs" style={{ margin: 0, fontSize: 36, lineHeight: 1.15, color: VINHO }}>{pg.titulo}</h1>
          {pagina !== 'soporte' && <span style={{ fontSize: 14, color: CINZA }}>{ui.atualizado}</span>}
        </div>
        <p style={{ margin: 0, fontSize: 18 }}><Texto t={pg.intro} /></p>
        {pg.secoes.map((s, i) => (
          <div key={i} style={{ display: 'contents' }}>
            <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h2 className="gs" style={{ margin: 0, fontSize: 21, lineHeight: 1.3, color: VINHO }}>{s.h}</h2>
              <Paragrafos p={s.p} />
            </section>
            {pagina === 'eliminar' && i === 1 && <FormExclusao lang={lang} />}
          </div>
        ))}
      </main>

      <footer style={{ background: '#FFFFFF', borderTop: '1px solid #EDE6E9' }}>
        <div style={{ maxWidth: 860, margin: '0 auto', padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14, color: CINZA, lineHeight: 1.6 }}>
          <span><strong>{ui.responsavel}:</strong> {EMPRESA.nome}, {EMPRESA.endereco}</span>
          <span><strong>{ui.contato}:</strong> <a href={`mailto:${CONTATO}`}>{CONTATO}</a> · <strong>{ui.telefone}:</strong> {EMPRESA.telefone}</span>
          <span>{ui.semVinculo}</span>
          <a href="/" style={{ fontWeight: 700, color: VINHO }}>{ui.abrirApp}</a>
        </div>
      </footer>
    </div>
  );
}
