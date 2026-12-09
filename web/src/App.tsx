// Navegação: login → nome e nacionalidade → app (barra de cima no computador, abas embaixo no celular).
import { pararAudio } from './audio';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ligado, useApp, useT } from './store';
import { TX } from './textos';
import { BY, IDS_T, QS, calcular, corrigir, escolher, montarProva, perguntaDoDia, shuffle, type Resultado, type Sessao } from './logic';
import { Dados, Login, NovaSenha } from './Entrada';
import { Ajuda, Assuntos, Cadastro, Compartilhar, Conta, Erros, Evolucao, Inicio, Pergunta, Privacidade, ResultadoTela, type Acoes } from './telas';
import { Avatar, Bandeira, NomeMarca, useComputador } from './ui';
import { InicioWeb } from './InicioWeb';
import { Landing } from './Landing';
import { AdminApp } from './Admin';
import { Guia, guiaVisto } from './Tour';
import { limparParamNovaSenha, supabase, veioTrocarSenha } from './supabase';
import { ConviteInstalar } from './Instalar';
import { recarregarSeNova } from './versao';

const TELAS = ['inicio', 'assuntos', 'pergunta', 'resultado', 'erros', 'evolucao', 'cadastro', 'ajuda', 'conta', 'dados', 'privacidade'];
const lerHash = () => { const h = window.location.hash.replace(/^#\/?/, ''); return TELAS.includes(h) ? h : 'inicio'; };

export default function App() {
  const app = useApp();
  const { modo, perfil, log, flags, flagsProntas, lang, erro } = app;
  const t_ = useT();
  const [tela, setTela] = useState(lerHash());
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [share, setShare] = useState(false);
  const [toast, setToast] = useState('');
  const tt = useRef<number>();
  // null = ainda verificando; administrador vê só o painel, nunca a área de aluno
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [guia, setGuia] = useState(false);
  const [mais, setMais] = useState(false);
  const computador = useComputador();
  // Quem não entrou vê a landing page; "Entrar" leva ao login (#/entrar)
  const [noLogin, setNoLogin] = useState(() => window.location.hash === '#/entrar' || veioTrocarSenha());
  // Voltou pelo link de "Esqueci minha senha": pede a senha nova antes de tudo
  const [novaSenha, setNovaSenha] = useState(veioTrocarSenha);
  const [avisoLogin, setAvisoLogin] = useState('');
  useEffect(() => {
    const f = () => setNovaSenha(true);
    window.addEventListener('minac-nova-senha', f);
    return () => window.removeEventListener('minac-nova-senha', f);
  }, []);
  useEffect(() => {
    // Link vencido ou aberto em outro aparelho: não entrou; mostra o aviso no "Já tenho conta"
    if (novaSenha && modo === 'out') { limparParamNovaSenha(); setNovaSenha(false); setAvisoLogin(t_('errLinkSenha')); }
  }, [novaSenha, modo, t_]);

  // Painel só para e-mails cadastrados como administradores (a checagem real fica no banco)
  useEffect(() => {
    if (modo !== 'user') { setAdmin(modo === 'loading' ? null : false); return; }
    let vivo = true;
    setAdmin(null);
    supabase.rpc('is_admin').then(({ data, error }) => { if (vivo) setAdmin(!error && data === true); });
    return () => { vivo = false; };
  }, [modo, app.email]);

  const avisar = useCallback((m: string) => {
    setToast(m); window.clearTimeout(tt.current); tt.current = window.setTimeout(() => setToast(''), 3200);
  }, []);
  useEffect(() => { if (erro) avisar(erro); }, [erro, avisar]);

  const ir = useCallback((t: string) => {
    if (recarregarSeNova('/' + t)) return;
    pararAudio();
    setShare(false);
    setMais(false);
    if (window.location.hash !== '#/' + t) window.location.hash = '/' + t;
    setTela(t);
    window.scrollTo({ top: 0 });
  }, []);
  useEffect(() => {
    const f = () => { setTela(lerHash()); setNoLogin(window.location.hash === '#/entrar'); };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);

  // Quem acabou de entrar (login ou visitante) começa sempre no início.
  const modoAnterior = useRef(modo);
  useEffect(() => {
    if (modoAnterior.current === 'out' && modo !== 'out' && modo !== 'loading') { ir('inicio'); }
    modoAnterior.current = modo;
  }, [modo, ir]);

  const iniciar = useCallback((s: Omit<Sessao, 'i' | 'ans' | 'start'>) => {
    if (!s.ids.length) { avisar(t_('nadaRevisar')); return; }
    setSessao({ ...s, i: 0, ans: {}, start: Date.now() });
    ir('pergunta');
  }, [avisar, ir, t_]);

  const acoes: Acoes = useMemo(() => ({
    ir, avisar,
    estudar: () => iniciar({ mode: 'treino', ids: escolher(log, QS.map((q) => q[0]), 10) }),
    prova: () => { setSessao(montarProva()); ir('pergunta'); },
    assunto: (n: number) => iniciar({ mode: 'assunto', n, ids: escolher(log, IDS_T[n], 10) }),
    revisarErros: () => iniciar({ mode: 'erros', ids: shuffle(calcular(log).errIds).slice(0, 10) }),
    revisarDesde: (id: number) => iniciar({ mode: 'erros', ids: [id, ...shuffle(calcular(log).errIds.filter((x) => x !== id)).slice(0, 9)] }),
    dia: () => iniciar({ mode: 'dia', ids: [perguntaDoDia()[0]] }),
    guia: () => { ir('inicio'); window.setTimeout(() => setGuia(true), 120); },
  }), [ir, avisar, iniciar, log]);

  const sessaoRef = useRef<Sessao | null>(null);
  sessaoRef.current = sessao;
  const terminar = useCallback(() => {
    const s = sessaoRef.current;
    if (!s) return;
    sessaoRef.current = null;
    const r = corrigir(s);
    if (s.mode === 'simulado') app.registrarProva(r.score, s.ids.map((id) => ({ id, ok: s.ans[id] === BY[id][3] })));
    setResultado(r);
    setSessao(null);
    ir('resultado');
  }, [app, ir]);

  const prontoParaGuia = flagsProntas && modo !== 'loading' && modo !== 'out' && admin === false && !!perfil.nome.trim() && !!perfil.nac && tela === 'inicio';
  useEffect(() => {
    if (!prontoParaGuia || guiaVisto()) return;
    const id = window.setTimeout(() => setGuia(true), 400);
    return () => window.clearTimeout(id);
  }, [prontoParaGuia]);

  if (modo === 'loading') return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Bandeira h={56} /></div>;
  if (modo === 'user' && novaSenha) return <NovaSenha onPronto={() => { limparParamNovaSenha(); setNovaSenha(false); avisar(t_('senhaTrocada')); }} />;
  if (modo === 'user' && admin === null) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Bandeira h={56} /></div>;
  if (modo === 'user' && admin) return <AdminApp email={app.email} sair={app.sair} foto={app.foto} nome={perfil.nome} />;
  if (modo === 'out') {
    const abrirLogin = () => { window.location.hash = '/entrar'; setNoLogin(true); window.scrollTo({ top: 0 }); };
    const voltarLanding = () => { window.location.hash = ''; setNoLogin(false); window.scrollTo({ top: 0 }); };
    return <>{noLogin ? <Login key={avisoLogin} avisar={avisar} voltar={voltarLanding} aviso={avisoLogin} /> : <Landing entrar={abrirLogin} />}{toast && <div className="toast" role="status">{toast}</div>}</>;
  }
  if (!perfil.nome.trim() || !perfil.nac || tela === 'dados') return <Dados onPronto={() => ir('inicio')} />;

  let t = tela;
  if (t === 'pergunta' && !sessao) t = 'inicio';
  if (t === 'resultado' && !resultado) t = 'inicio';
  if (['ajuda', 'assuntos', 'erros', 'evolucao'].includes(t) && !ligado(flags, t)) t = 'inicio';
  const tx = TX[lang];
  const navKey = t === 'pergunta' ? (sessao?.mode === 'simulado' ? 'prova' : 'estudar') : t === 'resultado' ? (resultado?.mode === 'simulado' ? 'prova' : 'estudar') : t;
  const item = (k: string, rotulo: string, onClick: () => void, extra?: JSX.Element) => (
    <button className="topo-item" data-tour={k} onClick={onClick} aria-current={navKey === k ? 'page' : undefined}>{rotulo}{extra}</button>
  );
  const erros = calcular(log).errIds.length;
  const aba = (k: string, rotulo: string, onClick: () => void, icone: JSX.Element, badge?: number) => (
    <button className="aba" data-tour={k} onClick={onClick} aria-current={navKey === k ? 'page' : undefined}>
      <span style={{ position: 'relative', display: 'flex' }}>{icone}{badge ? <span className="aba-badge">{badge > 99 ? '99+' : badge}</span> : null}</span>
      <span className="aba-rotulo">{rotulo}</span>
    </button>
  );
  const sv = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };

  return (
    <div className="shell">
      <header className="topo">
        <div className="topo-dentro">
        <button className="topo-marca" onClick={() => ir('inicio')} aria-label={t_('inicio')}><Bandeira h={26} /><NomeMarca size={20} /></button>
        <nav className="topo-nav" aria-label={t_('menuPrincipal')}>
          {item('inicio', t_('inicio'), () => ir('inicio'))}
          {ligado(flags, 'estudar') && item('estudar', tx.estudar, acoes.estudar)}
          {ligado(flags, 'prova') && item('prova', t_('provaTreino'), acoes.prova)}
          {ligado(flags, 'assuntos') && item('assuntos', t_('porAssunto'), () => ir('assuntos'))}
          {ligado(flags, 'erros') && item('erros', tx.erros, () => ir('erros'), erros ? <span className="topo-badge">{erros > 99 ? '99+' : erros}</span> : undefined)}
          {ligado(flags, 'evolucao') && item('evolucao', t_('evolucao'), () => ir('evolucao'))}
        </nav>
        {ligado(flags, 'ajuda') && <button className="topo-ajuda lift" data-tour="ajuda" onClick={() => ir('ajuda')}>{t_('queroAjuda')}</button>}
        <button className="topo-conta" data-tour="conta" onClick={() => ir('conta')} aria-current={navKey === 'conta' ? 'page' : undefined}>
          <span className="topo-aro"><Avatar foto={app.foto} nome={perfil.nome} s={38} fundo="#65103B" cor="#FFFFFF" fonte={17} /></span>
          <span className="topo-conta-txt"><strong>{perfil.nome.trim().split(' ')[0] || t_('visitante')}</strong><span>{tx.conta}</span></span>
        </button>
        </div>
      </header>
      <header className="topo-mobile">
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Bandeira h={24} /><NomeMarca size={18} /></span>
        <button onClick={() => ir('conta')} aria-label={tx.conta} style={{ width: 36, height: 36, borderRadius: 99, border: 0, padding: 0, background: 'transparent' }}><Avatar foto={app.foto} nome={perfil.nome} s={36} fundo="#65103B" cor="#FFFFFF" fonte={16} /></button>
      </header>
      <nav className="abas" aria-label={t_('menu')}>
        {aba('inicio', t_('inicio'), () => ir('inicio'), <svg {...sv}><path d="M3 11 12 4l9 7" /><path d="M5 10v10h14V10" /></svg>)}
        {ligado(flags, 'estudar') && aba('estudar', tx.estudar, acoes.estudar, <svg {...sv}><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 19V5" /></svg>)}
        {ligado(flags, 'prova') && aba('prova', t_('abaProva'), acoes.prova, <svg {...sv}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M9 2h6" /></svg>)}
        {ligado(flags, 'erros') && aba('erros', t_('abaErros'), () => ir('erros'), <svg {...sv}><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 17h0" /></svg>, erros)}
        <button className="aba" data-tour="mais" onClick={() => setMais(true)} aria-current={['assuntos', 'evolucao', 'conta', 'ajuda', 'privacidade'].includes(navKey) ? 'page' : undefined} aria-haspopup="dialog">
          <svg {...sv}><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></svg><span className="aba-rotulo">{tx.mais}</span>
        </button>
      </nav>
      {mais && (
        <div className="folha-fundo" onClick={() => setMais(false)}>
          <div className="folha" role="dialog" aria-modal="true" aria-label={t_('maisOpcoes')} onClick={(e) => e.stopPropagation()}>
            <span aria-hidden style={{ width: 40, height: 5, borderRadius: 99, background: '#E2E0E0', alignSelf: 'center', marginBottom: 6 }} />
            {ligado(flags, 'assuntos') && <button className="folha-item" onClick={() => ir('assuntos')}><svg {...sv}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>{t_('porAssunto')}</button>}
            {ligado(flags, 'evolucao') && <button className="folha-item" onClick={() => ir('evolucao')}><svg {...sv}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>{t_('evolucao')}</button>}
            <button className="folha-item" onClick={() => ir('conta')}><svg {...sv}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>{tx.conta}</button>
            {ligado(flags, 'ajuda') && (
              <button onClick={() => ir('ajuda')} style={{ marginTop: 8, textAlign: 'left', border: 0, borderRadius: 16, background: '#FEBE10', color: '#65103B', padding: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: 16, fontWeight: 800 }}>{tx.ajuda}</span><span style={{ fontSize: 14, lineHeight: 1.4 }}>{tx.ajudaSub}</span>
              </button>
            )}
            <button className="folha-item" onClick={() => { setMais(false); app.sair(); }}><svg {...sv}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5M21 12H9" /></svg>{t_('sairConta')}</button>
            <button className="btn btn-line" onClick={() => setMais(false)} style={{ marginTop: 8 }}>{t_('fechar')}</button>
          </div>
        </div>
      )}
      <main className="conteudo">
        <div className="miolo">
          {t === 'inicio' && (computador ? <InicioWeb a={acoes} /> : <Inicio a={acoes} />)}
          {t === 'assuntos' && <Assuntos a={acoes} />}
          {t === 'pergunta' && sessao && <Pergunta key={sessao.start} s={sessao} setS={setSessao} onResposta={(id, ok) => app.registrarResposta(id, ok, sessao.mode)} onFim={terminar} a={acoes} />}
          {t === 'resultado' && resultado && <ResultadoTela r={resultado} a={acoes} onShare={() => setShare(true)} />}
          {t === 'erros' && <Erros a={acoes} />}
          {t === 'evolucao' && <Evolucao a={acoes} />}
          {t === 'cadastro' && <Cadastro a={acoes} />}
          {t === 'ajuda' && <Ajuda a={acoes} />}
          {t === 'conta' && <Conta a={acoes} />}
          {t === 'privacidade' && <Privacidade a={acoes} />}
          {ligado(flags, 'ajuda') && t !== 'ajuda' && t !== 'pergunta' && (
            <button onClick={() => ir('ajuda')} className="ajuda-mobile" data-tour="ajuda">{tx.ajuda}</button>
          )}
        </div>
      </main>
      <footer className="rodape-web">
        <span style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          <Avatar foto={app.foto} nome={perfil.nome} s={34} fundo="#65103B" cor="#FFFFFF" fonte={15} />
          <span><strong style={{ display: 'block', fontSize: 15 }}>{perfil.nome.trim() || t_('visitante')}</strong><span style={{ fontSize: 14, color: '#4A4344' }}>{modo === 'user' ? t_('progGuardado') : t_('progNavegador')}</span></span>
        </span>
        <span style={{ flex: 1, fontSize: 14, lineHeight: 1.5, color: '#4A4344' }}>{t_('rodape')}</span>
        <a href={`/privacidad?lang=${lang}`} style={{ fontSize: 14 }}>{t_('privacidade')}</a>
        <button className="btn btn-line" onClick={app.sair} style={{ height: 42, fontSize: 15 }}>{modo === 'user' ? t_('sairConta') : t_('sair')}</button>
      </footer>
      {share && resultado && <Compartilhar score={resultado.score} onFechar={() => setShare(false)} />}
      {guia && t === 'inicio' && <Guia lang={lang} flags={flags} fechar={() => setGuia(false)} />}
      <ConviteInstalar lang={lang} ativo={modo === 'user' && t === 'inicio' && !guia && !mais && !share && guiaVisto() && ligado(flags, 'instalar_app')} />
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
