// Garante que quem escolhe espanhol (ou inglês) não vê frase em português:
// 1. todo dicionário tem as mesmas chaves nos três idiomas, sem texto vazio;
// 2. os textos em ES e EN não têm cara de português;
// 3. as telas do aluno não têm texto em português escrito direto no código (tem de vir do dicionário).
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DIC } from './i18n';
import { TX } from './textos';
import { EXP, QS, T } from './logic';
import { LEGAL, paginaDaRota } from './legal';

const LANGS = ['pt', 'en', 'es'] as const;
// Letras e palavras que existem em português e não em espanhol nem em inglês
const CARA_DE_PT = /[ãõêôâ]|\b(você|voce|não|seu|sua|seus|suas|também|olá|obrigad[oa]|nenhum|nenhuma|então|minha|meu|meus|prova|treino|pergunta|perguntas|acertou|começar)\b/i;

function chavesIguais(nome: string, d: Record<string, Record<string, string>>, vazioOk: string[] = []) {
  const base = Object.keys(d.pt).sort();
  for (const l of LANGS) {
    expect(Object.keys(d[l]).sort(), `${nome}: chaves de ${l}`).toEqual(base);
    for (const [k, v] of Object.entries(d[l])) if (!vazioOk.includes(k)) expect(String(v).trim(), `${nome}.${l}.${k} vazio`).not.toBe('');
  }
}
function semPortugues(nome: string, textos: Record<string, string>) {
  const ruins = Object.entries(textos).filter(([, v]) => CARA_DE_PT.test(v)).map(([k, v]) => `${k}: ${v}`);
  expect(ruins, `${nome} com texto em português`).toEqual([]);
}

describe('páginas legais (privacidade, termos, suporte, excluir conta)', () => {
  it('têm as mesmas chaves, seções e parágrafos em PT, EN e ES', () => {
    chavesIguais('legal.ui', { pt: LEGAL.pt.ui, en: LEGAL.en.ui, es: LEGAL.es.ui });
    for (const pg of ['privacidad', 'terminos', 'soporte', 'eliminar'] as const) {
      const forma = (l: 'pt' | 'en' | 'es') => LEGAL[l][pg].secoes.map((s) => s.p.map((x) => x.startsWith('- ')));
      for (const l of ['en', 'es'] as const) expect(forma(l), `${pg} em ${l}`).toEqual(forma('pt'));
    }
  });
  it('ES e EN não têm frase em português', () => {
    for (const l of ['es', 'en'] as const) {
      const t = LEGAL[l];
      const tudo: Record<string, string> = { ...t.ui };
      for (const pg of ['privacidad', 'terminos', 'soporte', 'eliminar'] as const) {
        tudo[`${pg}.titulo`] = t[pg].titulo; tudo[`${pg}.intro`] = t[pg].intro;
        t[pg].secoes.forEach((s, i) => { tudo[`${pg}.${i}.h`] = s.h; s.p.forEach((x, j) => { tudo[`${pg}.${i}.${j}`] = x; }); });
      }
      semPortugues(`legal.${l}`, tudo);
    }
  });
  it('os endereços públicos abrem a página certa', () => {
    expect(paginaDaRota('/privacidad')).toBe('privacidad');
    expect(paginaDaRota('/eliminar-cuenta/')).toBe('eliminar');
    expect(paginaDaRota('/Delete-Account')).toBe('eliminar');
    expect(paginaDaRota('/')).toBe(null);
  });
});

describe('dicionários', () => {
  it('telas (i18n.ts) têm as mesmas chaves em PT, EN e ES', () => chavesIguais('i18n', DIC));
  it('textos.ts tem as mesmas chaves em PT, EN e ES', () => chavesIguais('textos', TX, ['h1b']));
  it('ES e EN não têm frase em português', () => {
    for (const l of ['es', 'en'] as const) { semPortugues(`i18n.${l}`, DIC[l]); semPortugues(`textos.${l}`, TX[l]); }
  });
  it('assuntos têm nome e descrição nos três idiomas', () => {
    for (const t of T) for (const l of LANGS) { expect(t.curto[l]).toBeTruthy(); expect(t.desc[l]).toBeTruthy(); }
    for (const l of ['es', 'en'] as const) semPortugues(`assuntos.${l}`, Object.fromEntries(T.flatMap((t) => [[`${t.n}c`, t.curto[l]], [`${t.n}d`, t.desc[l]]])));
  });
  it('as 300 explicações existem em PT, EN e ES', () => {
    for (const l of LANGS) for (const q of QS) {
      const e = EXP[l][String(q[0])];
      expect(e?.p, `explicação ${q[0]} em ${l}`).toBeTruthy();
      expect(e?.l, `dica ${q[0]} em ${l}`).toBeTruthy();
    }
    for (const l of ['es', 'en'] as const) {
      semPortugues(`explicações.${l}`, Object.fromEntries(Object.entries(EXP[l]).flatMap(([k, v]) => [[`${k}.p`, v.p], [`${k}.l`, v.l]])));
    }
  });
});

// ---------- texto fixo nas telas ----------
const SRC = join(__dirname);
// Dicionários e o painel de administração (só o Rodrigo usa, em português) ficam de fora
const IGNORAR = new Set(['i18n.ts', 'textos.ts', 'Admin.tsx', 'i18n.test.ts']);
// Nome da marca e nomes dos idiomas (cada um escrito no próprio idioma, de propósito)
const MARCA = new Set(['Mi', 'Nacionalidad', 'by', 'HolaNomad', 'Português', 'English', 'Español']);

function semComentarios(s: string) {
  return s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
}

/** Devolve frases suspeitas: literais com cara de português (fora de um bloco "pt:") e texto solto no JSX. */
function suspeitos(arquivo: string, codigo: string) {
  const s = semComentarios(codigo);
  const achados: string[] = [];
  // Trechos "pt: { ... }" e "pt: '...'" são a versão em português de um dicionário: podem ter português
  const blocosPt: [number, number][] = [];
  const abre = /\bpt\s*:\s*\{/g;
  let b: RegExpExecArray | null;
  while ((b = abre.exec(s))) {
    let i = b.index + b[0].length, nivel = 1;
    while (i < s.length && nivel) { if (s[i] === '{') nivel++; else if (s[i] === '}') nivel--; i++; }
    blocosPt.push([b.index, i]);
  }
  const emBlocoPt = (i: number) => blocosPt.some(([a, z]) => i > a && i < z);
  const lit = /(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g;
  let m: RegExpExecArray | null;
  while ((m = lit.exec(s))) {
    const v = m[2];
    if (MARCA.has(v)) continue;
    if (!/\s/.test(v) && !/[ãõêôâ]/i.test(v)) continue; // identificadores, cores, chaves
    if (!CARA_DE_PT.test(v)) continue;
    const antes = s.slice(Math.max(0, m.index - 12), m.index);
    if (/\bpt\s*:\s*$/.test(antes) || emBlocoPt(m.index)) continue; // versão em português de um dicionário {pt, en, es}
    achados.push(`${arquivo}: ${v}`);
  }
  // Texto direto entre tags: >Texto<
  // (sem ; ( ) = [ ] no meio: isso é código TypeScript, como useState<string>(...), e não texto)
  const jsx = />([^<>{}();=[\]]*[A-Za-zÀ-ÿ]{3,}[^<>{}();=[\]]*)</g;
  while ((m = jsx.exec(s))) {
    const v = m[1].trim();
    if (!v || /^[,.;:?|&!]/.test(v) || v.split(/\s+/).every((w) => MARCA.has(w))) continue;
    if (/^[\w.,|&!?:'" -]*$/.test(v) && /[|&]|^\w+$/.test(v) && !/[A-Za-zÀ-ÿ]{3,}\s+[A-Za-zÀ-ÿ]{3,}/.test(v)) continue; // tipos TS
    achados.push(`${arquivo}: >${v}<`);
  }
  return achados;
}

describe('telas sem português fixo', () => {
  it('todo texto das telas do aluno vem do dicionário', () => {
    const arquivos = readdirSync(SRC).filter((f) => /\.(tsx?|ts)$/.test(f) && !IGNORAR.has(f) && !f.endsWith('.test.ts'));
    const achados = arquivos.flatMap((f) => suspeitos(f, readFileSync(join(SRC, f), 'utf8')));
    expect(achados).toEqual([]);
  });
});
