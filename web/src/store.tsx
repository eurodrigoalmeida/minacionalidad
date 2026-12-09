// Estado do app: visitante (salvo no navegador) ou conta (salvo no Supabase).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { diaMes, type Modo, type ProvaFeita, type Resposta } from './logic';
import type { Lang } from './textos';
import { tr, type Chave } from './i18n';

export type Perfil = { nome: string; nac: string; idioma: Lang; dataProva: string; meta: number };
export type Modo_ = 'loading' | 'out' | 'guest' | 'user';
type Guest = { perfil: Perfil; log: Resposta[]; history: ProvaFeita[] };

const GUEST_KEY = 'minac.visitante.v1';
const LANG_KEY = 'minac.idioma';
const PERFIL_VAZIO = (idioma: Lang): Perfil => ({ nome: '', nac: '', idioma, dataProva: '', meta: 20 });

function lerGuest(): Guest | null {
  try { const v = localStorage.getItem(GUEST_KEY); return v ? (JSON.parse(v) as Guest) : null; } catch { return null; }
}
function gravarGuest(g: Guest | null) {
  try { if (g) localStorage.setItem(GUEST_KEY, JSON.stringify(g)); else localStorage.removeItem(GUEST_KEY); } catch { /* navegador sem armazenamento */ }
}
function idiomaSalvo(): Lang {
  try { const v = localStorage.getItem(LANG_KEY); if (v === 'pt' || v === 'en' || v === 'es') return v; } catch { /* */ }
  // Por enquanto o site sempre abre em espanhol (quem já escolheu um idioma mantém o seu)
  return 'es';
}

type Ctx = {
  modo: Modo_;
  session: Session | null;
  email: string;
  /** Foto da conta Google (vazia para quem entrou com e-mail). */
  foto: string;
  perfil: Perfil;
  log: Resposta[];
  history: ProvaFeita[];
  flags: Record<string, boolean>;
  /** true quando as chaves já vieram do banco (o guia espera por isso). */
  flagsProntas: boolean;
  lang: Lang;
  erro: string;
  setLang: (l: Lang) => void;
  salvarPerfil: (p: Partial<Perfil>) => Promise<void>;
  registrarResposta: (id: number, ok: boolean, mode: Modo) => void;
  registrarProva: (score: number, respostas: Resposta[]) => void;
  zerar: () => Promise<void>;
  sair: () => Promise<void>;
};
const C = createContext<Ctx | null>(null);
/** "by HolaNomad" debaixo do nome: só quando ligado no painel. Funciona fora do provider (fica desligado). */
export const useAssinatura = () => { const v = useContext(C); return v ? ligado(v.flags, 'assinatura') : false; };
/** t('chave', {n: 1}) no idioma escolhido pelo aluno. */
export const useT = () => { const { lang } = useApp(); return (k: Chave, vars?: Record<string, string | number>) => tr(lang, k, vars); };
export const useApp = () => { const v = useContext(C); if (!v) throw new Error('fora do provider'); return v; };

export function AppProvider({ children }: { children: ReactNode }) {
  const [modo, setModo] = useState<Modo_>('loading');
  const [session, setSession] = useState<Session | null>(null);
  const [lang, setLangState] = useState<Lang>(idiomaSalvo());
  const langRef = useRef(lang);
  langRef.current = lang;
  useEffect(() => { document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang; document.title = tr(lang, 'titulo'); }, [lang]);
  const avisoErro = (k: Chave) => setErro(tr(langRef.current, k));
  const [perfil, setPerfil] = useState<Perfil>(PERFIL_VAZIO(lang));
  const [log, setLog] = useState<Resposta[]>([]);
  const [history, setHistory] = useState<ProvaFeita[]>([]);
  // Começa com as últimas chaves vistas neste navegador: o menu não pisca com função desligada
  const [flags, setFlags] = useState<Record<string, boolean>>(flagsGuardadas);
  const [flagsProntas, setFlagsProntas] = useState(false);
  const [erro, setErro] = useState('');
  const userRef = useRef<string | null>(null);
  // Gravações em andamento: quem sai da conta espera elas terminarem.
  const pendentes = useRef<Promise<unknown>[]>([]);
  // Gravações do perfil em fila: duas trocas rápidas de idioma não podem chegar fora de ordem ao banco
  const filaPerfil = useRef<Promise<unknown>>(Promise.resolve());
  const naFila = (f: () => PromiseLike<unknown>) => { const q = filaPerfil.current.then(f, f); filaPerfil.current = q.then(() => {}, () => {}); return q; };
  const guardar = (p: PromiseLike<unknown>) => { const q = Promise.resolve(p).catch(() => {}); pendentes.current.push(q); q.finally(() => { pendentes.current = pendentes.current.filter((x) => x !== q); }); };

  // Chaves de função (liga e desliga sem mexer no código)
  useEffect(() => {
    // Cada chave tem valor por plataforma; o site usa a coluna "web" (e "enabled" se ela ainda não existir)
    supabase.from('feature_flags').select('*').then(({ data }) => {
      if (data) {
        const f = Object.fromEntries((data as { key: string; enabled: boolean; web?: boolean | null }[]).map((x) => [x.key, x.web ?? x.enabled]));
        setFlags(f);
        try { localStorage.setItem(CHAVE_FLAGS, JSON.stringify(f)); } catch { /* */ }
      }
      setFlagsProntas(true);
    }, () => setFlagsProntas(true));
  }, []);

  const carregarConta = useCallback(async (s: Session) => {
    const uid = s.user.id;
    if (userRef.current === uid) return;
    userRef.current = uid;
    // Se a pessoa treinou como visitante, leva o progresso para a conta.
    const g = lerGuest();
    if (g) {
      const p = g.perfil;
      await supabase.from('profiles').upsert({ id: uid, nome: p.nome || null, nacionalidade: p.nac || null, idioma: p.idioma, data_prova: p.dataProva || null, meta_diaria: p.meta }, { onConflict: 'id', ignoreDuplicates: false });
      if (g.log.length) await supabase.from('answers').insert(g.log.map((r) => ({ question_id: r.id, correct: r.ok, mode: 'treino', created_at: r.at || new Date().toISOString() })));
      if (g.history.length) await supabase.from('mock_exams').insert(g.history.map((h) => ({ score: h.s, created_at: h.at || new Date().toISOString() })));
      gravarGuest(null);
    }
    const [pr, an, me] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
      supabase.from('answers').select('question_id, correct, created_at').order('created_at', { ascending: true }).limit(20000),
      supabase.from('mock_exams').select('score, created_at').order('created_at', { ascending: true }),
    ]);
    if (pr.error || an.error || me.error) avisoErro('errCarregar');
    const d = pr.data;
    if (!d) await supabase.from('profiles').insert({ id: uid, idioma: lang });
    const idioma = (d?.idioma as Lang) || lang;
    // Quem entra com Google/Apple já traz o nome: usamos o primeiro nome se o perfil ainda não tem.
    let nome = d?.nome || '';
    if (!nome) {
      const md = s.user.user_metadata || {};
      const cheio = String(md.given_name || md.full_name || md.name || '').trim();
      const primeiro = cheio.split(/\s+/)[0] || '';
      if (primeiro) { nome = primeiro; await supabase.from('profiles').update({ nome }).eq('id', uid); }
    }
    setPerfil({ nome, nac: d?.nacionalidade || '', idioma, dataProva: d?.data_prova || '', meta: d?.meta_diaria || 20 });
    setLangState(idioma);
    setLog((an.data || []).map((r) => ({ id: r.question_id, ok: r.correct, at: r.created_at })));
    setHistory((me.data || []).map((m) => ({ s: m.score, d: diaMes(m.created_at), at: m.created_at })));
    setModo('user');
  }, [lang]);

  useEffect(() => {
    let ativo = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!ativo) return;
      setSession(data.session);
      if (data.session) carregarConta(data.session);
      // Sem conta não se usa o site: cadastro é obrigatório. Quem treinou como visitante antes
      // guarda o progresso no navegador, e ele vai para a conta quando a pessoa entrar.
      else setModo('out');
    });
    const { data: sub } = supabase.auth.onAuthStateChange((ev, s) => {
      setSession(s);
      // Fora do callback: chamar o Supabase aqui dentro pode travar o login.
      if (ev === 'SIGNED_IN' && s && userRef.current !== s.user.id) setTimeout(() => carregarConta(s), 0);
      if (ev === 'SIGNED_OUT') { userRef.current = null; }
      if (ev === 'PASSWORD_RECOVERY') window.dispatchEvent(new Event('minac-nova-senha'));
    });
    return () => { ativo = false; sub.subscription.unsubscribe(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Visitante: tudo guardado no navegador
  useEffect(() => { if (modo === 'guest') gravarGuest({ perfil, log, history }); }, [modo, perfil, log, history]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem(LANG_KEY, l); } catch { /* */ }
    setPerfil((p) => ({ ...p, idioma: l }));
    const uid = userRef.current;
    if (uid) guardar(naFila(() => supabase.from('profiles').update({ idioma: l }).eq('id', uid)));
  }, []);


  const salvarPerfil = useCallback(async (p: Partial<Perfil>) => {
    setPerfil((old) => ({ ...old, ...p }));
    if (!userRef.current) return;
    const row: Record<string, unknown> = {};
    if (p.nome !== undefined) row.nome = p.nome || null;
    if (p.nac !== undefined) row.nacionalidade = p.nac || null;
    if (p.idioma !== undefined) row.idioma = p.idioma;
    if (p.dataProva !== undefined) row.data_prova = p.dataProva || null;
    if (p.meta !== undefined) row.meta_diaria = p.meta;
    const uid = userRef.current;
    const { error } = await naFila(() => supabase.from('profiles').update(row).eq('id', uid)) as { error: unknown };
    if (error) avisoErro('errSalvar');
  }, []);

  const registrarResposta = useCallback((id: number, ok: boolean, mode: Modo) => {
    const at = new Date().toISOString();
    setLog((l) => l.concat([{ id, ok, at }]));
    if (userRef.current) guardar(supabase.from('answers').insert({ question_id: id, correct: ok, mode, created_at: at }).then(({ error }) => { if (error) avisoErro('errResposta'); }));
  }, []);

  const registrarProva = useCallback((score: number, respostas: Resposta[]) => {
    const at = new Date().toISOString();
    setLog((l) => l.concat(respostas.map((r) => ({ ...r, at }))));
    setHistory((h) => h.concat([{ s: score, d: diaMes(at), at }]));
    if (userRef.current) {
      guardar(supabase.from('mock_exams').insert({ score, created_at: at }).then(({ error }) => { if (error) avisoErro('errProva'); }));
      guardar(supabase.from('answers').insert(respostas.map((r) => ({ question_id: r.id, correct: r.ok, mode: 'simulado', created_at: at }))));
    }
  }, []);

  const zerar = useCallback(async () => {
    setLog([]); setHistory([]);
    if (userRef.current) {
      await supabase.from('answers').delete().eq('user_id', userRef.current);
      await supabase.from('mock_exams').delete().eq('user_id', userRef.current);
    }
  }, []);

  const sair = useCallback(async () => {
    await Promise.all(pendentes.current);
    if (modo === 'user') await supabase.auth.signOut();
    gravarGuest(null);
    userRef.current = null;
    setPerfil(PERFIL_VAZIO(lang)); setLog([]); setHistory([]); setModo('out');
  }, [modo, lang]);

  const value = useMemo<Ctx>(() => ({
    modo, session, email: session?.user.email || '', foto: fotoDe(session), perfil, log, history, flags, flagsProntas, lang, erro,
    setLang, salvarPerfil, registrarResposta, registrarProva, zerar, sair,
  }), [modo, session, perfil, log, history, flags, flagsProntas, lang, erro, setLang, salvarPerfil, registrarResposta, registrarProva, zerar, sair]);

  return <C.Provider value={value}>{children}</C.Provider>;
}

/** Foto do Google (picture/avatar_url), em tamanho maior que o padrão de 96px. */
function fotoDe(s: Session | null) {
  const md = s?.user.user_metadata || {};
  const u = String(md.avatar_url || md.picture || '');
  return u.startsWith('https://') ? u.replace(/=s\d+-c$/, '=s200-c') : '';
}

// Recursos que só aparecem depois de ligados no painel (não piscam na tela enquanto carrega)
const DESLIGADOS_ATE_LIGAR = ['ajuda', 'assinatura', 'login_google', 'login_apple', 'instalar_app', 'ouvir', 'recuperar_senha'];
export const ligado = (flags: Record<string, boolean>, k: string) => (k in flags ? flags[k] : !DESLIGADOS_ATE_LIGAR.includes(k));

const CHAVE_FLAGS = 'minac.flags.v1';
function flagsGuardadas(): Record<string, boolean> {
  try { const v = JSON.parse(localStorage.getItem(CHAVE_FLAGS) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}
