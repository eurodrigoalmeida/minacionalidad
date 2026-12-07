// Regras do treino: as mesmas do protótipo v5 e do app do iPhone.
import perguntas from './data/perguntas.json';
import explicacoes from './data/explicacoes.json';
import { IBERO, SPRITE, TOPO, type Lang } from './textos';

export type Pergunta = [number, string, string[], number];
export const QS = perguntas as Pergunta[];
/** Explicação de cada pergunta: p = por que essa é a resposta, l = dica para lembrar. */
export type Explicacao = { p: string; l: string };
export const EXP = explicacoes as Record<string, Explicacao>;
export const BY: Record<number, Pergunta> = {};
QS.forEach((q) => { BY[q[0]] = q; });

export const T = [
  { n: 1, curto: 'Governo e leis', desc: 'Rei, Constituição, Parlamento, eleições', noExame: 10 },
  { n: 2, curto: 'Direitos e deveres', desc: 'Perguntas de verdadeiro ou falso', noExame: 3 },
  { n: 3, curto: 'Mapa da Espanha', desc: 'Comunidades, cidades, rios e montanhas', noExame: 3 },
  { n: 4, curto: 'Cultura e história', desc: 'Festas, artistas, livros e esporte', noExame: 2 },
  { n: 5, curto: 'Vida na Espanha', desc: 'Documentos, saúde, escola, trabalho', noExame: 7 },
];
export const IDS_T: Record<number, number[]> = {};
QS.forEach((q) => { const t = Math.floor(q[0] / 1000); (IDS_T[t] = IDS_T[t] || []).push(q[0]); });
export const L = ['A', 'B', 'C'];
export const SIM_SECONDS = 45 * 60;
export const NOTA_PASSA = 15;

export type Resposta = { id: number; ok: boolean; at?: string };
export type ProvaFeita = { d: string; s: number; at?: string };
export type Modo = 'treino' | 'simulado' | 'erros' | 'dia' | 'assunto';
export type Sessao = { mode: Modo; title: string; ids: number[]; i: number; ans: Record<number, number>; start: number };
export type Resultado = { mode: Modo; score: number; n: number; wrong: { id: number; q: string; yours: string; right: string }[] };

export function shuffle<X>(a: X[], r: () => number = Math.random): X[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
export function tOf(id: number) { return Math.floor(id / 1000); }
export function hojeMadrid() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date()); }

export function stats(log: Resposta[]) {
  const m: Record<number, { att: number; ok: number; last: boolean }> = {};
  log.forEach((e) => { const s = m[e.id] || (m[e.id] = { att: 0, ok: 0, last: false }); s.att++; if (e.ok) s.ok++; s.last = e.ok; });
  return m;
}

export type Tarefa = (typeof T)[number] & { ids: number[]; total: number; seen: number; cov: number; acc: number; att: number; tag: string; tagBg: string; tagColor: string };

/**
 * Nota de hoje: quantas das 25 a pessoa acertaria se fizesse a prova agora.
 * Para cada assunto vale a última resposta de cada pergunta já vista
 * (quem errou e depois acertou conta como acerto). Assunto ainda não
 * estudado conta como chute (1 em 3, ou 1 em 2 nas de verdadeiro ou falso).
 * Assim, quem fez só uma prova de treino vê a nota daquela prova.
 */
export function calcular(log: Resposta[]) {
  const st = stats(log);
  let esperado = 0;
  const tarefas: Tarefa[] = T.map((t) => {
    const ids = IDS_T[t.n]; let seen = 0, att = 0, okLast = 0;
    ids.forEach((id) => { const s = st[id]; if (s) { seen++; att += s.att; if (s.last) okLast++; } });
    const acc = seen ? okLast / seen : 0; const cov = seen / ids.length;
    const chute = ids.reduce((x, id) => x + 1 / BY[id][2].length, 0) / ids.length;
    esperado += t.noExame * (seen ? acc : chute);
    let tag = 'Ainda não estudou', tagBg = '#F0EFEF', tagColor = '#4A4344';
    if (seen) {
      if (acc >= 0.8) { tag = 'Bom'; tagBg = '#E3F3E9'; tagColor = '#1F8A4C'; }
      else if (acc >= 0.6) { tag = 'Médio'; tagBg = '#FFF4D2'; tagColor = '#8a6400'; }
      else { tag = 'Precisa estudar'; tagBg = '#FBE7E5'; tagColor = '#961B29'; }
    }
    return { ...t, ids, total: ids.length, seen, cov: Math.round(cov * 100), acc, att, tag, tagBg, tagColor };
  });
  const vistas = Object.keys(st).length;
  const nota = Math.max(0, Math.min(25, Math.round(esperado)));
  const readiness = Math.round((nota / 25) * 100);
  const errIds = Object.keys(st).filter((id) => !st[Number(id)].last).map(Number);
  const weak = tarefas.filter((t) => t.seen && t.acc < 0.8).sort((a, b) => a.acc - b.acc)[0];
  return { st, tarefas, readiness, nota, errIds, weak, vistas, temNota: vistas > 0 };
}

/** Até 3 erros, depois as não vistas, depois as já acertadas. */
export function escolher(log: Resposta[], ids: number[], n: number) {
  const st = stats(log);
  const wrong = ids.filter((id) => st[id] && !st[id].last);
  const unseen = ids.filter((id) => !st[id]);
  const rest = ids.filter((id) => st[id] && st[id].last);
  return shuffle(wrong).slice(0, 3).concat(shuffle(unseen), shuffle(rest)).slice(0, n);
}

export function montarProva(): Sessao {
  let ids: number[] = [];
  T.forEach((t) => { ids = ids.concat(shuffle(IDS_T[t.n]).slice(0, t.noExame)); });
  return { mode: 'simulado', title: 'Prova de treino', ids, i: 0, ans: {}, start: Date.now() };
}

export function corrigir(s: Sessao): Resultado {
  let score = 0; const wrong: Resultado['wrong'] = [];
  s.ids.forEach((id) => {
    const q = BY[id]; const a = s.ans[id]; const ok = a === q[3];
    if (ok) score++;
    else wrong.push({ id, q: q[1], yours: a == null ? 'nada' : L[a] + ') ' + q[2][a], right: L[q[3]] + ') ' + q[2][q[3]] });
  });
  return { mode: s.mode, score, n: s.ids.length, wrong };
}

export function perguntaDoDia() {
  const dayN = Math.floor(Date.parse(hojeMadrid()) / 86400000);
  return QS[dayN % QS.length];
}

export function diaMes(iso?: string) {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'Europe/Madrid', day: '2-digit', month: '2-digit' }).format(iso ? new Date(iso) : new Date());
}

// Nome: maiúscula em cada palavra, partículas em minúscula.
const PARTICULAS = ['da', 'de', 'do', 'das', 'dos', 'e', 'del', 'la', 'y'];
export function capitalizar(v: string) {
  return v.replace(/(^|[\s-])(\p{L}+)/gu, (_m, a: string, w: string, i: number) => {
    if (i > 0 && PARTICULAS.includes(w.toLowerCase())) return a + w.toLowerCase();
    return a + w.charAt(0).toUpperCase() + w.slice(1);
  });
}

// Países e bandeiras
const LOCALE: Record<Lang, string> = { pt: 'pt-BR', en: 'en', es: 'es' };
export function nomePais(code: string, lang: Lang) {
  try { return new Intl.DisplayNames([LOCALE[lang]], { type: 'region' }).of(code) || code; } catch { return code; }
}
export function posBandeira(c: string) {
  const i = SPRITE.indexOf(c);
  return i < 0 ? '0 0' : `-${(i % 16) * 32}px -${Math.floor(i / 16) * 32}px`;
}
export function semAcento(s: string) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
export function listaPaises(lang: Lang, busca: string) {
  const q = semAcento(busca.trim());
  const filtra = (c: string) => !q || semAcento(nomePais(c, lang)).includes(q);
  const resto = SPRITE.filter((c) => !TOPO.includes(c)).filter(filtra)
    .map((c) => ({ code: c, nome: nomePais(c, lang) }))
    .sort((a, b) => a.nome.localeCompare(b.nome, LOCALE[lang]));
  return TOPO.filter(filtra).map((c) => ({ code: c, nome: nomePais(c, lang) })).concat(resto);
}
export function eIbero(c: string) { return IBERO.includes(c); }
export { LOCALE };

/** A nota do cartão principal é a da última prova de treino; o estudo depois dela aparece como estimativa. */
export function notaDaProva(log: Resposta[], history: ProvaFeita[]) {
  const ult = history.reduce<ProvaFeita | null>((x, h) => (!x || Date.parse(h.at || '') >= Date.parse(x.at || '') ? h : x), null);
  if (!ult) return null;
  const t = Date.parse(ult.at || '') || 0;
  const depois = t ? log.filter((r) => r.at && Date.parse(r.at) > t).length : 0;
  const diaDe = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date(ms));
  const dias = t ? Math.round((Date.parse(diaDe(Date.now())) - Date.parse(diaDe(t))) / 86400000) : 0;
  return { nota: ult.s, dias, depois, refazer: dias >= 3 || depois >= 30 };
}

