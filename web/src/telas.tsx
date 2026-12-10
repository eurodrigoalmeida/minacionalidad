// Telas internas: início, assuntos, pergunta, resultado, erros, evolução, cadastro, ajuda e conta.
import { AjudaInicio, AjudaResultado } from './Pitch';
import { ouvirPergunta, pararAudio } from './audio';
import { useEffect, useState } from 'react';
import { ligado, useApp, useT } from './store';
import { tr, type Chave } from './i18n';
import { TX, type Lang } from './textos';
import {
  BY, EXP, L, NOTA_PASSA, QS, SIM_SECONDS, T, calcular, semanaEDias, eHispano, eIbero, notaDaProva, posBandeira, hojeMadrid, nomePais, perguntaDoDia, motivoDoDia,
  type Resultado, type Sessao,
} from './logic';
import { entrarCom, supabase } from './supabase';
import { EmailForm } from './EmailForm';
import { temGoogleDireto, useGoogleLogin } from './GoogleBotao';
import { AppleIco, Avatar, ComNegrito, Flag, GoogleIco, IconeAssunto, Logo, Titulo } from './ui';

export type Acoes = {
  ir: (tela: string) => void;
  estudar: () => void;
  prova: () => void;
  assunto: (n: number) => void;
  revisarErros: () => void;
  revisarDesde: (id: number) => void;
  dia: () => void;
  avisar: (m: string) => void;
  guia: () => void;
};

const card = { background: '#FFFFFF', borderRadius: 20, padding: 22 } as const;

export function textoProva(dataProva: string, meta: number, lang: Lang) {
  if (!dataProva) return { titulo: tr(lang, 'provaQuando'), sub: tr(lang, 'provaQuandoSub') };
  const dias = Math.round((Date.parse(dataProva) - Date.parse(hojeMadrid())) / 86400000);
  const titulo = dias > 1 ? tr(lang, 'provaFaltam', { n: dias }) : dias === 1 ? tr(lang, 'provaAmanha') : dias === 0 ? tr(lang, 'provaHoje') : tr(lang, 'provaComoFoi');
  return { titulo, sub: tr(lang, 'provaMeta', { n: meta }) };
}

// ---------- INÍCIO ----------
export const TN = {
  pt: { titulo: 'Sua nota na última prova', semProva: 'Faça sua primeira prova de treino para ver sua nota.', primeira: 'Fazer a primeira prova', nova: 'Fazer nova prova', hoje: 'Prova feita hoje', ontem: 'Prova feita ontem', ha: 'Prova feita há {n} dias', desde: 'Pelo que você estudou desde então, hoje tiraria uns {n}.', velha: 'Sua nota pode ter mudado. Faça outra prova para atualizar.', folga: 'Na última prova você passou com folga!', limite: 'Na última prova você passou, mas no limite. Continue!', falta: 'Na última prova faltaram {n} acertos para passar.' },
  en: { titulo: 'Your score on your last test', semProva: 'Take your first practice test to see your score.', primeira: 'Take my first test', nova: 'Take a new test', hoje: 'Test taken today', ontem: 'Test taken yesterday', ha: 'Test taken {n} days ago', desde: 'Based on what you studied since, today you would get about {n}.', velha: 'Your score may have changed. Take another test to update it.', folga: 'You passed your last test comfortably!', limite: 'You passed your last test, but only just. Keep going!', falta: 'On your last test you were {n} correct answers short.' },
  es: { titulo: 'Tu nota en el último examen', semProva: 'Haz tu primer examen de práctica para ver tu nota.', primeira: 'Hacer el primer examen', nova: 'Hacer otro examen', hoje: 'Examen hecho hoy', ontem: 'Examen hecho ayer', ha: 'Examen hecho hace {n} días', desde: 'Por lo que estudiaste desde entonces, hoy sacarías unos {n}.', velha: 'Tu nota puede haber cambiado. Haz otro examen para actualizarla.', folga: '¡En el último examen aprobaste con holgura!', limite: 'En el último examen aprobaste, pero justo. ¡Sigue así!', falta: 'En el último examen te faltaron {n} aciertos para aprobar.' },
};

/** Botão grande da grade de atalhos do Início no celular. */
function Atalho({ onClick, fundo, cor, borda, icFundo, icCor, d, titulo, sub }: {
  onClick: () => void; fundo: string; cor: string; borda?: string; icFundo: string; icCor: string; d: string; titulo: string; sub: string;
}) {
  return (
    <button className="card-btn" onClick={onClick} style={{ textAlign: 'left', border: borda || 0, borderRadius: 22, background: fundo, color: cor, padding: 16, minHeight: 156, display: 'flex', flexDirection: 'column', justifyContent: 'flex-start', gap: 10 }}>
      <span style={{ width: 52, height: 52, borderRadius: 99, background: icFundo, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={icCor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg></span>
      <span><span style={{ display: 'block', fontSize: 19, fontWeight: 800, lineHeight: 1.2 }}>{titulo}</span><span style={{ display: 'block', fontSize: 14, marginTop: 3, opacity: 0.9, lineHeight: 1.3 }}>{sub}</span></span>
    </button>
  );
}

const ic = {
  fogo: 'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z',
  livro: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5',
  relogio: 'M12 5a8 8 0 1 0 0 16a8 8 0 1 0 0-16zM12 9v4l2 2M9 2h6',
  grade: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  alerta: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 7v6M12 17h0',
  estrela: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z',
  agenda: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4',
};
const Tile = ({ d, fundo, cor, s = 46, i = 24 }: { d: string; fundo: string; cor: string; s?: number; i?: number }) => (
  <span style={{ width: s, height: s, flex: 'none', borderRadius: 14, background: fundo, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width={i} height={i} viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg></span>
);
const Seta = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#65103B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}><path d="M9 6l6 6-6 6" /></svg>;

// Início do celular (v7, versão 3e do protótipo): meta do dia com a ação principal em cima,
// depois uma grade de atalhos grandes (prova, nota, assuntos, erros). O computador usa o InicioWeb.
export function Inicio({ a }: { a: Acoes }) {
  const { lang, perfil, log, history, flags, modo } = useApp();
  const tx = TX[lang];
  const tn = TN[lang];
  const t_ = useT();
  const c = calcular(log);
  const comProva = ligado(flags, 'prova');
  const np = comProva ? notaDaProva(log, history) : null;
  // Sem prova de treino ligada, volta a mostrar a estimativa pelas respostas
  const nota = comProva ? np?.nota ?? null : c.temNota ? c.nota : null;
  const vazio = nota == null;
  const apto = !vazio && nota >= NOTA_PASSA;
  const primeiro = perfil.nome.trim().split(' ')[0];
  const dia = perguntaDoDia();
  const motivo = motivoDoDia(lang);
  const pv = textoProva(perfil.dataProva, perfil.meta, lang);
  const { semana, seguidos } = semanaEDias(log);
  const meta = perfil.meta || 20;
  const feitas = semana[semana.length - 1].n;
  const pct = Math.min(100, Math.round((feitas / meta) * 100));
  const rotuloEstudar = feitas === 0 ? t_('mComecar') : feitas >= meta ? t_('mMetaOk') : t_('mContinuar');
  const comEvolucao = ligado(flags, 'evolucao');
  const abrirNota = comEvolucao && !vazio ? () => a.ir('evolucao') : comProva ? a.prova : a.estudar;
  const branco = { background: '#FFFFFF', borderRadius: 20, border: '2px solid #E2E0E0' } as const;

  return (
    <>
      <div>
        <h1 style={{ fontSize: 32, lineHeight: 1.1 }}>{primeiro ? `¡Hola, ${primeiro}!` : `¡Hola!`}</h1>
        <p style={{ margin: '6px 0 0', fontSize: 16, lineHeight: 1.4, color: '#4A4344' }}>{t_('jaViuProva', { a: c.vistas, b: QS.length })}</p>
      </div>

      {ligado(flags, 'estudar') && (
        <div style={{ background: '#ED1C2A', borderRadius: 20, padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: 0.5, color: '#FFFFFF' }}>{t_('mMetaHoje')}</span>
            {seguidos > 0 && <span style={{ fontSize: 14, fontWeight: 600, color: '#FFFFFF', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 4 }}>{seguidos} {t_('stDias')}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ic.fogo} /></svg></span>}
          </div>
          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 40, fontWeight: 700, lineHeight: 1, color: '#FFFFFF' }}>{feitas}<span style={{ fontSize: 20, color: '#FFFFFF' }}> {t_('mMetaDe', { n: meta })}</span></div>
          <span role="progressbar" aria-valuemin={0} aria-valuemax={meta} aria-valuenow={Math.min(feitas, meta)} style={{ display: 'block', height: 14, background: 'rgba(255,255,255,0.3)', borderRadius: 99 }}><span style={{ display: 'block', height: '100%', borderRadius: 99, background: '#FEBE10', width: `${pct}%` }} /></span>
          <button onClick={a.estudar} className="btn" style={{ height: 58, background: '#FFFFFF', color: '#ED1C2A', fontSize: 19, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ED1C2A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ic.livro} /></svg>{rotuloEstudar}
          </button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
        {comProva && <Atalho onClick={a.prova} fundo="#FEBE10" cor="#65103B" icFundo="#FFFFFF" icCor="#65103B" d={ic.relogio} titulo={tx.prova} sub={tx.provaSub} />}
        <button className="card-btn" data-tour="nota" onClick={abrirNota} style={{ textAlign: 'left', border: 0, borderRadius: 22, background: '#65103B', color: '#FFFFFF', padding: 16, minHeight: 156, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 14, color: '#F2E3EB' }}>{t_('mNota')}</span>
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
            <span className="gs" style={{ fontSize: 36, fontWeight: 700, lineHeight: 1, whiteSpace: 'nowrap' }}>{vazio ? '–' : nota}<span style={{ fontSize: 14, color: '#E7C9D8' }}> {tx.de25}</span></span>
            {!vazio && <span style={{ fontSize: 12, fontWeight: 800, whiteSpace: 'nowrap', padding: '4px 8px', borderRadius: 99, border: `2px solid ${apto ? '#FEBE10' : '#FFFFFF'}`, background: apto ? '#FEBE10' : 'transparent', color: apto ? '#65103B' : '#FFFFFF' }}>{apto ? t_('apto') : t_('naoApto')}</span>}
          </span>
          <span style={{ display: 'block', position: 'relative', width: '100%', height: 8, background: 'rgba(255,255,255,0.22)', borderRadius: 99 }}>
            <span style={{ display: 'block', height: '100%', borderRadius: 99, background: '#FEBE10', width: `${vazio ? 0 : Math.round((nota / 25) * 100)}%` }} />
            <span style={{ position: 'absolute', left: '60%', top: -4, width: 3, height: 16, background: '#FFFFFF', borderRadius: 2 }} />
          </span>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#FEBE10' }}>{vazio ? (comProva ? tn.primeira : t_('semNota')) : comEvolucao ? `${t_('mVerEvol')} →` : ''}</span>
        </button>
        {ligado(flags, 'assuntos') && <Atalho onClick={() => a.ir('assuntos')} fundo="#FFFFFF" cor="#65103B" borda="2px solid #E2E0E0" icFundo="#F2E3EB" icCor="#65103B" d={ic.grade} titulo={tx.assunto} sub={t_('mTemas', { n: T.length })} />}
        {ligado(flags, 'erros') && <Atalho onClick={() => a.ir('erros')} fundo="#FFFFFF" cor="#65103B" borda="2px solid #E2E0E0" icFundo="#FCE7E9" icCor="#961B29" d={ic.alerta} titulo={tx.erros} sub={`${c.errIds.length} ${tx.paraRevisar}`} />}
      </div>

      <AjudaInicio abrir={() => a.ir('ajuda')} />

      <div style={{ ...branco, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><Tile d={ic.estrela} fundo="#FFF1C7" cor="#8a6400" s={36} i={20} /><span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}><span style={{ fontSize: 14, fontWeight: 700, color: '#8a6400' }}>{tx.dia}</span>{motivo && <span style={{ fontSize: 14, color: '#4A4344' }}>{motivo}</span>}</span></div>
        <div lang="es" style={{ fontSize: 18, fontWeight: 600, lineHeight: 1.4 }}>{dia[1]}</div>
        <button onClick={a.dia} className="btn" style={{ border: '2px solid #65103B', background: '#FFFFFF', color: '#65103B' }}>{tx.responder}</button>
      </div>

      <button className="card-btn" onClick={() => a.ir('conta')} style={{ ...branco, textAlign: 'left', padding: 16, display: 'flex', gap: 14, alignItems: 'center', color: '#65103B' }}>
        <Tile d={ic.agenda} fundo="#E6EEF8" cor="#1E4F8F" />
        <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontSize: 18, fontWeight: 700 }}>{pv.titulo}</span><span style={{ display: 'block', fontSize: 15, color: '#4A4344', marginTop: 2 }}>{pv.sub}</span></span>
        <Seta />
      </button>

      {modo === 'guest' && (
        <div style={{ background: '#F2E3EB', borderRadius: 20, padding: '22px 26px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' }}>
          <span><span style={{ display: 'block', fontWeight: 700, fontSize: 19 }}>{tx.naoPerca}</span><span style={{ display: 'block', fontSize: 16, color: '#4A4344', lineHeight: 1.5, marginTop: 4 }}>{tx.guardeSub}</span></span>
          <button onClick={() => a.ir('cadastro')} className="btn btn-maroon">{tx.guardar}</button>
        </div>
      )}
    </>
  );
}

// ---------- ASSUNTOS ----------
export function Assuntos({ a }: { a: Acoes }) {
  const { log, lang } = useApp();
  const t_ = useT();
  const c = calcular(log);
  return (
    <>
      <Titulo sub={t_('assuntosSub')}>{TX[lang].assunto}</Titulo>
      <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
        {c.tarefas.map((t) => (
          <button key={t.n} className="card-btn" onClick={() => a.assunto(t.n)} style={{ textAlign: 'left', border: 0, background: '#FFFFFF', borderRadius: 20, padding: 24, display: 'flex', flexDirection: 'column', gap: 12, color: '#65103B' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: 8 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}><IconeAssunto n={t.n} s={54} i={28} /><span style={{ fontSize: 22, fontWeight: 700 }}>{t.curto[lang]}</span></span>
              <span style={{ flex: 'none', fontSize: 14, fontWeight: 700, padding: '4px 10px', borderRadius: 99, background: t.tagBg, color: t.tagColor }}>{t_(t.tag)}</span>
            </span>
            <span style={{ fontSize: 16, color: '#4A4344' }}>{t.desc[lang]}</span>
            <span style={{ display: 'block', width: '100%', height: 10, background: '#F0EFEF', borderRadius: 99, overflow: 'hidden' }}><span style={{ display: 'block', height: '100%', background: '#65103B', borderRadius: 99, width: `${t.cov}%` }} /></span>
            <span style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontSize: 15, color: '#4A4344' }}><span>{t_('jaViu', { a: t.seen, b: t.total })}</span><span style={{ fontWeight: 700, color: '#ED1C2A' }}>{t_('treinar')}</span></span>
          </button>
        ))}
      </div>
    </>
  );
}

// ---------- PERGUNTA ----------
export function Pergunta({ s, setS, onResposta, onFim, a }: {
  s: Sessao; setS: (s: Sessao) => void; onResposta: (id: number, ok: boolean) => void; onFim: () => void; a: Acoes;
}) {
  const { lang, flags } = useApp();
  const t_ = useT();
  const [agora, setAgora] = useState(Date.now());
  const sim = s.mode === 'simulado';
  const titulo = s.mode === 'simulado' ? t_('provaTreino') : s.mode === 'erros' ? TX[lang].erros : s.mode === 'dia' ? t_('perguntaDia')
    : s.mode === 'assunto' && s.n ? T.find((x) => x.n === s.n)!.curto[lang] : TX[lang].estudar;
  const exp = EXP[lang][String(s.ids[s.i])];
  useEffect(() => {
    if (!sim) return;
    const iv = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(iv);
  }, [sim]);
  const rest = Math.max(0, SIM_SECONDS - Math.floor((agora - s.start) / 1000));
  useEffect(() => { if (sim && rest <= 0) onFim(); }, [sim, rest, onFim]);
  useEffect(() => () => pararAudio(), []);

  const id = s.ids[s.i]; const q = BY[id]; const escolhida = s.ans[id];
  const respondida = escolhida != null; const revela = !sim && respondida; const ultima = s.i === s.ids.length - 1; const acertou = escolhida === q[3];
  const nRes = s.ids.filter((x) => s.ans[x] != null).length;

  function responder(k: number) {
    if (!sim && respondida) return;
    setS({ ...s, ans: { ...s.ans, [id]: k } });
    if (!sim) onResposta(id, k === q[3]);
  }
  function proxima() {
    pararAudio();
    if (!ultima) setS({ ...s, i: s.i + 1 }); else onFim();
  }
  function ouvir() { ouvirPergunta(id, q[1], () => a.avisar(t_('semVoz'))); }
  const proxOk = sim || respondida;

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 17, fontWeight: 600, color: '#4A4344' }}>{titulo} · {t_('perguntaN', { a: s.i + 1, b: s.ids.length })}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {sim && <span style={{ fontSize: 18, fontWeight: 700, color: rest < 300 ? '#961B29' : '#65103B' }}>{t_('tempo')}: {Math.floor(rest / 60)}:{String(rest % 60).padStart(2, '0')}</span>}
          <button onClick={() => a.ir('inicio')} className="btn btn-line" style={{ height: 44, fontSize: 16, fontWeight: 600 }}>{t_('sair')}</button>
        </span>
      </div>
      <div style={{ height: 8, background: '#E2E0E0', borderRadius: 99, overflow: 'hidden' }}><div style={{ height: '100%', background: '#65103B', width: `${Math.round(((s.i + (respondida ? 1 : 0)) / s.ids.length) * 100)}%` }} /></div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
        <div style={{ flex: '999 1 520px', minWidth: 0, background: '#FFFFFF', borderRadius: 24, padding: 'clamp(20px, 3vw, 32px)', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 20, flexWrap: 'wrap' }}>
            <h2 lang="es" style={{ fontFamily: 'Inter, system-ui, sans-serif', fontSize: 'clamp(22px, 2.4vw, 28px)', lineHeight: 1.35, fontWeight: 700, flex: '1 1 300px' }}>{q[1]}</h2>
            {ligado(flags, 'ouvir') && <button onClick={ouvir} style={{ flex: 'none', height: 46, padding: '0 18px', borderRadius: 99, border: '2px solid #65103B', background: '#FFFFFF', color: '#65103B', fontWeight: 700, fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#65103B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></svg>{t_('ouvir')}
            </button>}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {q[2].map((texto, k) => {
              let bg = '#FFFFFF', borda = '#E2E0E0', bBg = '#F0EFEF', bCor = '#65103B';
              if (revela) {
                if (k === q[3]) { bg = '#E3F3E9'; borda = '#1F8A4C'; bBg = '#1F8A4C'; bCor = '#FFFFFF'; }
                else if (k === escolhida) { bg = '#FBE7E5'; borda = '#961B29'; bBg = '#961B29'; bCor = '#FFFFFF'; }
              } else if (sim && k === escolhida) { bg = '#F2E3EB'; borda = '#65103B'; bBg = '#65103B'; bCor = '#FFFFFF'; }
              return (
                <button key={k} onClick={() => responder(k)} disabled={revela} aria-pressed={k === escolhida}
                  style={{ textAlign: 'left', minHeight: 64, borderRadius: 16, padding: '14px 18px', display: 'flex', gap: 16, alignItems: 'center', fontSize: 19, lineHeight: 1.35, border: `2px solid ${borda}`, background: bg, color: '#65103B' }}>
                  <span style={{ width: 36, height: 36, flex: 'none', borderRadius: 99, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 16, background: bBg, color: bCor }}>{L[k]}</span>
                  <span lang="es">{texto}</span>
                </button>
              );
            })}
          </div>
          {revela && (
            <div role="status" style={{ borderRadius: 18, padding: 20, display: 'flex', flexDirection: 'column', gap: 10, background: acertou ? '#E3F3E9' : '#FBE7E5' }}>
              <div style={{ fontWeight: 700, fontSize: 22, color: acertou ? '#1F8A4C' : '#961B29' }}>{acertou ? t_('acertou') : t_('errou')}</div>
              <div style={{ fontSize: 17 }}>{t_('certaE')} <strong lang="es">{L[q[3]]}) {q[2][q[3]]}</strong></div>
              {exp && (
                <>
                  <div style={{ fontSize: 17, lineHeight: 1.55, color: '#4A4344' }}>
                    <strong style={{ display: 'block', fontSize: 15, color: '#65103B', marginBottom: 2 }}>{t_('porQue')}</strong>{exp.p}
                  </div>
                  <div style={{ fontSize: 16, lineHeight: 1.5, color: '#65103B', background: 'rgba(255,255,255,0.7)', borderRadius: 12, padding: '10px 14px', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#B08000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', marginTop: 2 }}><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z" /></svg>
                    <span><strong>{t_('lembrar')}</strong> {exp.l}</span>
                  </div>
                </>
              )}
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
            {sim && s.i > 0 && <button onClick={() => setS({ ...s, i: s.i - 1 })} className="btn btn-line" style={{ height: 56 }}>{t_('voltar')}</button>}
            <button onClick={proxima} disabled={!proxOk} className="btn" style={{ height: 56, padding: '0 36px', background: !proxOk ? '#E2E0E0' : sim && ultima ? '#FEBE10' : '#ED1C2A', color: !proxOk ? '#6E6868' : sim && ultima ? '#65103B' : '#FFFFFF' }}>
              {sim ? (ultima ? t_('terminarProva') : t_('proxima')) : (ultima ? t_('verResultado') : t_('proxima'))}
            </button>
          </div>
        </div>

        {sim && (
          <aside style={{ flex: '1 1 280px', maxWidth: 340, background: '#FFFFFF', borderRadius: 24, padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 18 }}>{t_('perguntasProva')}</div>
            <div style={{ fontSize: 15, color: '#4A4344' }}>{t_('respondeu', { a: nRes, b: s.ids.length })}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 8 }}>
              {s.ids.map((x, k) => {
                const feita = s.ans[x] != null; const cur = k === s.i;
                return <button key={x} onClick={() => setS({ ...s, i: k })} aria-label={t_('perguntaAria', { n: k + 1 })} aria-current={cur ? 'step' : undefined}
                  style={{ height: 44, borderRadius: 10, fontSize: 15, fontWeight: 700, border: `2px solid ${cur ? '#FEBE10' : feita ? '#65103B' : '#B5B1B1'}`, background: feita ? '#65103B' : '#FFFFFF', color: feita ? '#FFFFFF' : '#65103B' }}>{k + 1}</button>;
              })}
            </div>
            <button onClick={onFim} className="btn btn-yellow">{t_('terminarProva')}</button>
          </aside>
        )}
      </div>
    </>
  );
}

// ---------- RESULTADO ----------
export function ResultadoTela({ r, a, onShare }: { r: Resultado; a: Acoes; onShare: () => void }) {
  const { modo, lang } = useApp();
  const t_ = useT();
  const sim = r.mode === 'simulado'; const passou = r.score >= NOTA_PASSA;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
      <div style={{ flex: '1 1 360px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ borderRadius: 24, padding: '40px 28px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center', background: sim ? (passou ? '#1F8A4C' : '#961B29') : '#ED1C2A', color: '#FFFFFF' }}>
          <span className="gs" style={{ fontSize: 42, fontWeight: 700, lineHeight: 1.1 }}>{sim ? (passou ? t_('passou') : t_('naoPassou')) : r.score === r.n ? t_('acertouTudo') : t_('muitoBem')}</span>
          <span style={{ fontSize: 24, fontWeight: 600 }}>{t_('acertouN', { a: r.score, b: r.n })}</span>
          <span style={{ fontSize: 17, color: '#F2E3EB', lineHeight: 1.5 }}>{sim ? (passou ? t_('resPassou') : t_('resNaoPassou')) : t_('resEstudo')}</span>
        </div>
        {sim && (
          <button onClick={onShare} className="btn" style={{ height: 58, background: '#FFFFFF', color: '#1F8A4C', border: '2px solid #1F8A4C', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1F8A4C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 21l1.6-4.8A8.5 8.5 0 1 1 8 19.6z" /></svg>{t_('mandarWa')}
          </button>
        )}
        {modo === 'guest' && (
          <div style={{ background: '#65103B', color: '#FFFFFF', borderRadius: 20, padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 20 }}>{t_('guardeResultado')}</div>
            <div style={{ fontSize: 16, color: '#F2E3EB', lineHeight: 1.5 }}>{t_('guardeResultadoSub')}</div>
            <button onClick={() => a.ir('cadastro')} className="btn btn-yellow">{TX[lang].guardar}</button>
          </div>
        )}
        <AjudaResultado prova={sim} abrir={() => a.ir('ajuda')} />
        <button onClick={() => a.ir('inicio')} className="btn btn-line" style={{ height: 56, border: '2px solid #65103B' }}>{t_('voltarInicio')}</button>
      </div>
      <div style={{ flex: '1.4 1 420px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {r.wrong.length > 0 && (
          <>
            <h2 style={{ fontSize: 26 }}>{t_('oQueErrou')}</h2>
            {r.wrong.map((w) => (
              <div key={w.id} style={{ background: '#FFFFFF', borderRadius: 16, padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div lang="es" style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.4 }}>{w.q}</div>
                <div style={{ fontSize: 16, color: '#961B29' }}>{t_('voceMarcou')} <span lang="es">{w.yours || t_('semResposta')}</span></div>
                <div style={{ fontSize: 16, color: '#1F8A4C' }}>{t_('certaE')} <strong lang="es">{w.right}</strong></div>
              </div>
            ))}
            <div style={{ fontSize: 15, color: '#4A4344' }}>{t_('vaoParaErros', { e: TX[lang].erros })}</div>
          </>
        )}
      </div>
    </div>
  );
}

// ---------- ERROS ----------
export function Erros({ a }: { a: Acoes }) {
  const { log, lang } = useApp();
  const t_ = useT();
  const c = calcular(log);
  const falhas = (id: number) => c.st[id].att - c.st[id].ok;
  const lista = [...c.errIds].sort((x, y) => falhas(y) - falhas(x)).slice(0, 60);
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <Titulo sub={c.errIds.length ? t_('errosSubClique') : t_('errosSub')}>{TX[lang].erros}</Titulo>
        {c.errIds.length > 0 && <button onClick={a.revisarErros} className="btn btn-yellow lift" style={{ height: 56 }}>{t_('revisarAgora')}</button>}
      </div>
      {c.errIds.length ? (
        <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
          {lista.map((id) => {
            const n = Math.floor(id / 1000);
            const f = falhas(id);
            return (
              <button key={id} onClick={() => a.revisarDesde(id)} className="card-btn lift" style={{ textAlign: 'left', border: 0, background: '#FFFFFF', borderRadius: 20, padding: 20, display: 'flex', flexDirection: 'column', gap: 12, color: '#65103B' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <IconeAssunto n={n} s={34} i={18} />
                  <span style={{ flex: 1, fontSize: 14, fontWeight: 700, color: '#4A4344' }}>{T.find((x) => x.n === n)?.curto[lang]}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, background: '#FBE7E5', color: '#961B29', borderRadius: 99, padding: '3px 10px', whiteSpace: 'nowrap' }}>{f <= 1 ? t_('errouVez') : t_('errouVezes', { n: f })}</span>
                </span>
                <span lang="es" style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.4 }}>{BY[id][1]}</span>
                <span style={{ fontSize: 15, fontWeight: 700, color: '#ED1C2A' }}>{t_('revisarDesta')} →</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div style={{ background: '#E3F3E9', borderRadius: 20, padding: 32, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontSize: 20, fontWeight: 700, color: '#1F8A4C' }}>{t_('semErros')}</span>
          <span style={{ fontSize: 16, color: '#4A4344' }}>{t_('semErrosSub')}</span>
        </div>
      )}
    </>
  );
}

// ---------- EVOLUÇÃO ----------
export function Evolucao({ a }: { a: Acoes }) {
  const { log, history, lang } = useApp();
  const t_ = useT();
  const c = calcular(log);
  const ult = history.slice(-6);
  return (
    <>
      <h1 style={{ fontSize: 36 }}>{t_('evolucao')}</h1>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <div style={{ ...card, flex: '1.3 1 420px', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ fontWeight: 700, fontSize: 20 }}>{t_('suasProvas')}</div>
            <div style={{ fontSize: 15, color: '#4A4344' }}>{t_('notaHoje')} <strong style={{ color: '#65103B' }}>{c.temNota ? `${c.nota} ${TX[lang].de25}` : '–'}</strong></div>
          </div>
          {ult.length ? (
            <>
              {/* Legenda da linha do 15 fora do gráfico: nunca fica atrás de uma barra */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 700, color: '#1F8A4C' }}>
                <span aria-hidden style={{ width: 22, borderTop: '2px dashed #1F8A4C' }} />{t_('passaCom')}
              </div>
              <div style={{ position: 'relative', height: 180, display: 'flex', alignItems: 'flex-end', gap: 20, borderBottom: '2px solid #E2E0E0', padding: '0 8px' }}>
                <div style={{ position: 'absolute', left: 0, right: 0, bottom: 96, borderTop: '2px dashed #1F8A4C' }} />
                {ult.map((h, k) => (
                  <div key={k} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                    <span style={{ fontSize: 18, fontWeight: 700 }}>{h.s}</span>
                    <div style={{ width: '100%', maxWidth: 64, borderRadius: '8px 8px 0 0', height: Math.max(6, Math.round((h.s / 25) * 160 - 24)), background: h.s >= NOTA_PASSA ? '#1F8A4C' : '#961B29' }} />
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 20, padding: '0 8px' }}>{ult.map((h, k) => <span key={k} style={{ flex: 1, textAlign: 'center', fontSize: 14, color: '#4A4344' }}>{h.d}</span>)}</div>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
              <div style={{ fontSize: 17, color: '#4A4344' }}>{t_('primeiraProvaAqui')}</div>
              <button onClick={a.prova} className="btn btn-maroon">{TX[lang].prova}</button>
            </div>
          )}
        </div>
        <div style={{ flex: '1 1 340px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ ...card, padding: 24, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ fontWeight: 700, fontSize: 20, marginBottom: 8 }}>{t_('cadaAssunto')}</div>
            {c.tarefas.map((t) => (
              <div key={t.n} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '12px 0', borderBottom: '1px solid #F0EFEF' }}>
                <span style={{ fontSize: 17, fontWeight: 600 }}>{t.curto[lang]}</span>
                <span style={{ flex: 'none', fontSize: 14, fontWeight: 700, padding: '5px 12px', borderRadius: 99, background: t.tagBg, color: t.tagColor }}>{t_(t.tag)}</span>
              </div>
            ))}
          </div>
          {c.weak && (
            <div style={{ background: '#FFF4D2', borderRadius: 20, padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 17, lineHeight: 1.5 }}>{t_('dica')} <strong>{c.weak.curto[lang]}</strong>.</div>
              <button onClick={() => a.assunto(c.weak!.n)} className="btn btn-red">{t_('estudarX', { t: c.weak.curto[lang] })}</button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// ---------- QUALIFICAÇÃO (cadastro e ajuda) ----------
// Guardamos a chave da opção; para o banco vai o texto em português (é o que o painel mostra).
const QUAL: { key: string; label: Chave; opts: Chave[] }[] = [
  { key: 'tempo', label: 'qTempo', opts: ['qTempo1', 'qTempo2', 'qTempo3'] },
  { key: 'dele', label: 'qDele', opts: ['qDele1', 'qDele2', 'qDele3'] },
];
const qualParaBanco = (q: Record<string, string>, k: string) => (q[k] ? tr('pt', q[k] as Chave) : '');
function Qualificacao({ qual, setQual }: { qual: Record<string, string>; setQual: (q: Record<string, string>) => void }) {
  const t_ = useT();
  const { perfil } = useApp();
  return (
    <>
      {QUAL.filter((g) => !(g.key === 'dele' && perfil.nac && eHispano(perfil.nac))).map((g) => (
        <div key={g.key} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 16, fontWeight: 600 }}>{t_(g.label)}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {g.opts.map((o) => {
              const on = qual[g.key] === o;
              return <button key={o} type="button" aria-pressed={on} onClick={() => setQual({ ...qual, [g.key]: o })} style={{ height: 48, padding: '0 18px', borderRadius: 12, fontSize: 16, fontWeight: 600, border: `2px solid ${on ? '#ED1C2A' : '#B5B1B1'}`, background: on ? '#ED1C2A' : '#FFFFFF', color: on ? '#FFFFFF' : '#65103B' }}>{t_(o)}</button>;
            })}
          </div>
        </div>
      ))}
    </>
  );
}

async function enviarLead(kind: 'cadastro' | 'ajuda', d: { nome: string; whatsapp: string; email: string; nac: string; qual: Record<string, string>; nota: number | null; idioma: Lang }) {
  const { error } = await supabase.rpc('submit_lead', {
    p_kind: kind, p_nome: d.nome, p_whatsapp: d.whatsapp, p_email: d.email, p_nacionalidade: d.nac || '',
    p_tempo_espanha: qualParaBanco(d.qual, 'tempo') || null, p_dele: qualParaBanco(d.qual, 'dele') || null, p_nota: d.nota, p_idioma: d.idioma, p_consentimento: true,
  });
  if (error) throw new Error(error.message);
}

// ---------- CADASTRO (guardar progresso) ----------
export function Cadastro({ a }: { a: Acoes }) {
  const { modo, perfil, log, lang, email, flags } = useApp();
  const [wa, setWa] = useState('');
  const [qual, setQual] = useState<Record<string, string>>({});
  const [aceito, setAceito] = useState(false);
  const t_ = useT();
  const entrar = (p: 'google' | 'apple') => entrarCom(p).catch(() => a.avisar(t_('erroEntrar')));
  const entrarGoogle = useGoogleLogin(ligado(flags, 'login_google') && temGoogleDireto(), () => a.avisar(t_('erroGoogle')));
  const google = () => (temGoogleDireto() ? entrarGoogle() : entrar('google'));
  const sociais = ligado(flags, 'login_apple') || ligado(flags, 'login_google');

  async function depoisDaConta() {
    if (wa.trim() && aceito) {
      try { await enviarLead('cadastro', { nome: perfil.nome, whatsapp: wa, email: '', nac: perfil.nac, qual, nota: calcular(log).temNota ? calcular(log).nota : null, idioma: lang }); } catch { /* lead é opcional aqui */ }
    }
    a.avisar(t_('prontoGuardado'));
    a.ir('inicio');
  }

  if (modo === 'user') {
    return (
      <>
        <Titulo>{t_('jaGuardado')}</Titulo>
        <div style={{ ...card, fontSize: 17 }}>{t_('entrouCom')} <strong>{email}</strong>. {t_('tudoSalvo')}</div>
        <button onClick={() => a.ir('inicio')} className="btn btn-maroon" style={{ alignSelf: 'flex-start' }}>{t_('voltarInicio')}</button>
      </>
    );
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'stretch' }}>
      <div style={{ flex: '1 1 340px', ...card, padding: 32, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h1 style={{ fontSize: 36, lineHeight: 1.12, letterSpacing: '-0.01em' }}>{TX[lang].guardar}</h1>
        {calcular(log).vistas > 0 && (
          <p style={{ margin: 0, fontSize: 17, lineHeight: 1.55, color: '#4A4344' }}><ComNegrito texto={t_('cadResumo')} vars={{ a: calcular(log).vistas, b: calcular(log).errIds.length }} /></p>
        )}
        {([[t_('benef1'), 'M4 5h16v11H4zM8 20h8M12 16v4'], [t_('benef2'), 'M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z'], [t_('benef3'), 'M5 12l5 5L20 7']] as [string, string][]).map(([t, d]) => (
          <div key={t} style={{ display: 'flex', gap: 14, alignItems: 'center', fontSize: 17, lineHeight: 1.45 }}>
            <span style={{ width: 42, height: 42, flex: 'none', borderRadius: 13, background: '#F2E3EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#65103B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
            </span>{t}
          </div>
        ))}
      </div>
      <div style={{ flex: '1.3 1 420px', ...card, padding: 32, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <h2 style={{ margin: 0, fontSize: 22 }}>{t_('cadComo')}</h2>
        {sociais && (
          <>
            <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              {ligado(flags, 'login_apple') && <button onClick={() => entrar('apple')} className="btn" style={{ height: 56, background: '#000', color: '#FFF', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}><AppleIco c="#FFF" />{t_('entrarApple')}</button>}
              {ligado(flags, 'login_google') && (<button onClick={google} className="btn btn-line" style={{ height: 56, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}><GoogleIco />{t_('entrarGoogle')}</button>)}
            </div>
            <div style={{ textAlign: 'center', fontSize: 15, color: '#4A4344' }}>{t_('ouEmail')}</div>
          </>
        )}
        <label className="rot" style={{ fontSize: 16 }}>{t_('waOpcional')}
          <input className="campo" type="tel" inputMode="tel" placeholder="+34 600 000 000" value={wa} onChange={(e) => setWa(e.target.value)} />
        </label>
        {wa.trim() && (
          <>
            <Qualificacao qual={qual} setQual={setQual} />
            <label style={{ display: 'flex', gap: 12, alignItems: 'flex-start', fontSize: 15, lineHeight: 1.5, color: '#4A4344' }}><input type="checkbox" checked={aceito} onChange={(e) => setAceito(e.target.checked)} style={{ width: 22, height: 22, margin: 0, flex: 'none' }} />{t_('aceito')}</label>
          </>
        )}
        <EmailForm onPronto={depoisDaConta} />
        <a href="#/privacidade" style={{ fontSize: 15 }}>{t_('privacidade')}</a>
      </div>
    </div>
  );
}

// ---------- ASSESSORIA (antiga "Quero ajuda"), com teste A/B ----------
// A: a pessoa deixa só o WhatsApp e a assessoria chama.
// B: botão verde abre o WhatsApp da assessoria com mensagem pronta.
// O sorteio é fixo por conta (vem do id), então a pessoa vê sempre a mesma versão.
// Sem número da assessoria configurado no painel, todo mundo vê a A.
type Variante = 'a' | 'b';
export function varianteDoId(id: string): Variante {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % 2 === 0 ? 'a' : 'b';
}
export function escolherVariante(versao: string, numero: string, id: string): Variante {
  if (!numero.replace(/[^0-9]/g, '')) return 'a';
  if (versao === 'a' || versao === 'b') return versao;
  return varianteDoId(id || 'anonimo');
}
const WA_ICO = (cor: string) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 1-13.3 7.9L3 21l1.2-4.5A9 9 0 1 1 21 12z" /></svg>;

export function Ajuda({ a }: { a: Acoes }) {
  const { perfil, log, lang, email, session } = useApp();
  const c = calcular(log);
  const nac = perfil.nac;
  const ibero = !nac || eIbero(nac);
  const nacNome = nac ? nomePais(nac, lang) : '';
  const primeiro = perfil.nome.trim().split(' ')[0];
  const t_ = useT();
  const [cfg, setCfg] = useState<{ versao: string; numero: string } | null>(null);
  const [wa, setWa] = useState('+34 ');
  const [estado, setEstado] = useState<'form' | 'enviando' | 'ok'>('form');
  const [erro, setErro] = useState('');

  useEffect(() => {
    supabase.from('config_site').select('key,value').then(({ data }) => {
      const m: Record<string, string> = {};
      ((data as { key: string; value: string }[]) || []).forEach((r) => { m[r.key] = r.value; });
      setCfg({ versao: m.ajuda_versao || 'teste', numero: m.whatsapp_assessoria || '' });
    }, () => setCfg({ versao: 'a', numero: '' }));
  }, []);
  const variante: Variante | null = cfg ? escolherVariante(cfg.versao, cfg.numero, session?.user.id || '') : null;
  useEffect(() => { if (variante) supabase.rpc('registrar_visita_ajuda', { p_variante: variante }).then(() => {}, () => {}); }, [variante]);

  const msg = t_('asMsg', { n: primeiro || '', p: nacNome ? ` (${nacNome})` : '' });
  const linkWa = cfg ? `https://wa.me/${cfg.numero.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(msg)}` : '';
  const registrar = (v: Variante, whatsapp: string) => supabase.rpc('contato_assessoria', {
    p_variante: v, p_nome: perfil.nome.trim(), p_whatsapp: whatsapp, p_email: email, p_nacionalidade: nac || '', p_nota: c.temNota ? c.nota : null, p_idioma: lang,
  });
  const waOk = wa.replace(/[^0-9]/g, '').length >= 9;

  async function pedirA() {
    setErro('');
    if (!waOk) { setErro(t_('asErrWa')); return; }
    setEstado('enviando');
    const { error } = await registrar('a', wa);
    if (error) { setErro(t_('errEnviar')); setEstado('form'); return; }
    setEstado('ok');
  }
  function abrirB() {
    registrar('b', '').then(() => {}, () => {});
    setEstado('ok');
  }

  const ok = { icon: '✓', bg: '#1F8A4C', color: '#FFFFFF', border: '#1F8A4C' };
  const todo = { icon: '', bg: '#FFFFFF', color: '#4A4344', border: '#B5B1B1' };
  const check = [
    { t: t_('chkProva'), s: c.readiness >= 60 ? t_('asProvaOk') : t_('asProvaTodo'), ...(c.readiness >= 60 ? ok : todo) },
    ...(nac && eHispano(nac) ? [] : [{ t: t_('chkDele'), s: t_('asDeleSub'), ...todo }]),
    { t: t_('chkMorar', { n: ibero ? 2 : 10 }), s: nac ? t_('asMorarSub', { p: nacNome }) : t_('asMorarGeral'), ...todo },
    { t: t_('asDocs') + (nacNome ? ` (${nacNome})` : ''), s: t_('asDocsSub'), ...todo },
  ];
  const caixaOk = { background: '#E3F3E9', borderRadius: 18, padding: 20, display: 'flex', flexDirection: 'column' as const, gap: 8 };
  const btnContorno = { alignSelf: 'flex-start' as const, marginTop: 6, height: 52, padding: '0 20px', borderRadius: 14, border: '2px solid #65103B', background: '#FFFFFF', color: '#65103B', fontWeight: 700, fontSize: 17 };

  return (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
        <div style={{ ...card, flex: '1.2 1 380px', padding: 28, display: 'flex', flexDirection: 'column', gap: 18, boxShadow: '0 10px 30px rgba(101,16,59,.08)' }}>
          <img src="/logo-by-holanomad.svg" alt="Mi Nacionalidad by HolaNomad" style={{ height: 34, width: 'auto', alignSelf: 'flex-start', maxWidth: '100%' }} />
          <h1 style={{ fontSize: 36, lineHeight: 1.12, letterSpacing: '-0.01em', margin: 0 }}>{t_('asTitulo')}</h1>
          <p style={{ margin: 0, fontSize: 17, lineHeight: 1.55, color: '#4A4344' }}>{t_('asSub')}</p>
          {!variante && <div style={{ height: 64 }} />}
          {variante === 'a' && (estado === 'ok' ? (
            <div role="status" style={caixaOk}>
              <div style={{ fontWeight: 800, color: '#1F8A4C', fontSize: 20 }}>{t_('asProntoA', { n: primeiro || '' })}</div>
              <div style={{ fontSize: 17, color: '#4A4344', lineHeight: 1.5 }}>{t_('asProntoASub', { w: wa.trim() })}</div>
              <button onClick={() => a.ir('inicio')} style={btnContorno}>{t_('voltarEstudar')}</button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 480 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, background: '#FAF7F2', borderRadius: 14, padding: '14px 16px' }}>
                <span style={{ fontSize: 17, fontWeight: 700 }}>{[perfil.nome.trim(), nacNome || t_('asSemNac')].filter(Boolean).join(' · ')}</span>
                {email && <span style={{ fontSize: 15, color: '#4A4344' }}>{email}</span>}
              </div>
              <label className="rot" style={{ fontSize: 18 }}>{t_('seuWa')}<input className="campo" type="tel" inputMode="tel" autoComplete="tel" value={wa} onChange={(e) => setWa(e.target.value)} style={{ fontSize: 20 }} /></label>
              <span style={{ fontSize: 15, color: '#4A4344', lineHeight: 1.5, marginTop: -6 }}>{t_('asWaDica')}</span>
              {erro && <div role="alert" style={{ background: '#FBE7E5', color: '#961B29', borderRadius: 12, padding: '12px 14px', fontSize: 16, fontWeight: 600 }}>{erro}</div>}
              <button onClick={pedirA} disabled={estado === 'enviando'} className="lift" style={{ height: 64, border: 0, borderRadius: 16, background: waOk ? '#FEBE10' : '#E2E0E0', color: waOk ? '#65103B' : '#6E6868', fontWeight: 800, fontSize: 19, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                {WA_ICO(waOk ? '#65103B' : '#6E6868')}{estado === 'enviando' ? t_('enviando') : t_('asChamem')}
              </button>
              <span style={{ fontSize: 14, color: '#4A4344', lineHeight: 1.5, textAlign: 'center' }}>{t_('asAceiteA')}</span>
            </div>
          ))}
          {variante === 'b' && (estado === 'ok' ? (
            <div role="status" style={caixaOk}>
              <div style={{ fontWeight: 800, color: '#1F8A4C', fontSize: 20 }}>{t_('asAbrimos')}</div>
              <div style={{ fontSize: 17, color: '#4A4344', lineHeight: 1.5 }}>{t_('asAbrimosSub')}</div>
              <a href={linkWa} target="_blank" rel="noopener noreferrer" style={{ ...btnContorno, display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>{t_('asTentar')}</a>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 480 }}>
              <span style={{ fontSize: 17, color: '#4A4344', lineHeight: 1.5 }}>{t_('asTocarB')}</span>
              <div style={{ background: '#E3F3E9', borderRadius: '16px 16px 4px 16px', padding: '14px 16px', fontSize: 17, lineHeight: 1.5, color: '#1E3A2A' }}>{msg}</div>
              <a href={linkWa} target="_blank" rel="noopener noreferrer" onClick={abrirB} className="lift" style={{ height: 64, borderRadius: 16, background: '#1F8A4C', color: '#FFFFFF', fontWeight: 800, fontSize: 19, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, textDecoration: 'none' }}>
                {WA_ICO('#FFFFFF')}{t_('asFalarWa')}
              </a>
              <span style={{ fontSize: 14, color: '#4A4344', lineHeight: 1.5, textAlign: 'center' }}>{t_('asNadaB')}</span>
            </div>
          ))}
        </div>
        <div style={{ flex: '1 1 340px', background: '#FFFFFF', borderRadius: 22, padding: '20px 24px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontWeight: 800, fontSize: 18 }}>{t_('asPede')}</span>
          <span style={{ fontSize: 15, color: '#4A4344', lineHeight: 1.5, marginTop: 4 }}>{t_('asPedeSub')}</span>
          {check.map((x) => (
            <div key={x.t} style={{ display: 'flex', gap: 14, alignItems: 'center', padding: '14px 0', borderBottom: '1px solid #F0EFEF' }}>
              <span style={{ width: 32, height: 32, flex: 'none', boxSizing: 'border-box', borderRadius: 99, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 800, background: x.bg, color: x.color, border: `2px solid ${x.border}` }}>{x.icon}</span>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}><span style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.35 }}>{x.t}</span><span style={{ fontSize: 15, color: '#4A4344', lineHeight: 1.4 }}>{x.s}</span></span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

// ---------- CONTA ----------
export function Conta({ a }: { a: Acoes }) {
  const { perfil, lang, setLang, salvarPerfil, modo, email, foto, zerar, sair, log, history } = useApp();
  const nome = perfil.nome.trim();
  const [confirmar, setConfirmar] = useState(false);
  const [excluir, setExcluir] = useState<'' | 'pergunta' | 'excluindo'>('');
  const t_ = useT();
  const c = calcular(log);
  const excluirConta = async () => {
    setExcluir('excluindo');
    const { error } = await supabase.rpc('excluir_minha_conta');
    if (error) { setExcluir('pergunta'); a.avisar(t_('erroExcluir')); return; }
    a.avisar(t_('contaExcluida'));
    await sair();
  };
  const pv = textoProva(perfil.dataProva, perfil.meta, lang);
  const linha = { display: 'flex', alignItems: 'center', gap: 14, width: '100%', padding: '16px 4px', border: 0, borderBottom: '1px solid #F0EFEF', background: 'transparent', color: '#65103B', fontSize: 17, fontWeight: 600, textAlign: 'left' } as const;
  const seta = <span aria-hidden style={{ marginLeft: 'auto', color: '#B5B1B1', fontSize: 20 }}>›</span>;
  return (
    <>
      <h1 style={{ fontSize: 36, margin: 0 }}>{TX[lang].conta}</h1>
      <div style={{ background: '#65103B', color: '#FFFFFF', borderRadius: 24, padding: 28, display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'center' }}>
        <span style={{ display: 'flex', gap: 18, alignItems: 'center', flex: '1 1 340px', minWidth: 0 }}>
          <Avatar foto={foto} nome={nome} s={76} fundo="#FFFFFF" cor="#65103B" fonte={32} />
          <span style={{ minWidth: 0 }}>
            <span className="gs" style={{ display: 'block', fontWeight: 700, fontSize: 26 }}>{nome || t_('visitante')}</span>
            <span style={{ display: 'block', fontSize: 15, color: '#E7C9D8', marginTop: 4, overflowWrap: 'anywhere' }}>{modo === 'user' ? email : t_('progNavegador')}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, color: '#E7C9D8', marginTop: 6, flexWrap: 'wrap' }}>
              {perfil.nac && <Flag pos={posBandeira(perfil.nac)} />}{t_('nacionalidade')} {perfil.nac ? nomePais(perfil.nac, lang) : t_('naoInformada')} · <button onClick={() => a.ir('dados')} style={{ border: 0, background: 'transparent', padding: 0, color: '#FFFFFF', textDecoration: 'underline', fontSize: 15 }}>{t_('mudar')}</button>
            </span>
          </span>
        </span>
        <span style={{ display: 'flex', gap: 12, flexWrap: 'wrap', flex: '1 1 300px', justifyContent: 'flex-end' }}>
          {([[c.vistas, t_('stVistas')], [history.length, t_('ctProvas')], [c.errIds.length, t_('stErros')]] as [number, string][]).map(([n, r]) => (
            <span key={r} style={{ background: 'rgba(255,255,255,.1)', borderRadius: 16, padding: '12px 18px', flex: '1 1 96px', maxWidth: 200 }}>
              <span className="gs" style={{ display: 'block', fontSize: 30, fontWeight: 700, lineHeight: 1 }}>{n}</span>
              <span style={{ display: 'block', fontSize: 14, color: '#E7C9D8', marginTop: 4 }}>{r}</span>
            </span>
          ))}
        </span>
      </div>
      {modo === 'guest' && (
        <div style={{ background: '#FFF4D2', borderRadius: 20, padding: '18px 22px', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <span style={{ flex: '1 1 260px' }}><strong style={{ display: 'block', fontSize: 18 }}>{TX[lang].naoPerca}</strong><span style={{ fontSize: 15, color: '#4A4344' }}>{TX[lang].guardeSub}</span></span>
          <button onClick={() => a.ir('cadastro')} className="btn btn-maroon lift">{TX[lang].guardar}</button>
        </div>
      )}
      <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
        <div style={{ ...card, padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <span style={{ fontSize: 13, fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', color: '#ED1C2A' }}>{t_('suaProva')}</span>
          <span style={{ fontWeight: 700, fontSize: 20 }}>{pv.titulo}</span>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 15, color: '#4A4344' }}>{t_('mostramosDias')}
            <input className="campo" type="date" aria-label={t_('provaQuando')} value={perfil.dataProva} onChange={(e) => salvarPerfil({ dataProva: e.target.value })} style={{ fontSize: 17 }} />
          </label>
          <div style={{ fontWeight: 700, fontSize: 17, marginTop: 4 }}>{t_('quantasPorDia')}</div>
          <div style={{ display: 'flex', gap: 10 }}>
            {[10, 20, 30].map((m) => (
              <button key={m} onClick={() => salvarPerfil({ meta: m })} aria-pressed={perfil.meta === m} style={{ flex: 1, height: 52, borderRadius: 12, fontWeight: 700, fontSize: 19, border: `2px solid ${perfil.meta === m ? '#ED1C2A' : '#B5B1B1'}`, background: perfil.meta === m ? '#ED1C2A' : '#FFFFFF', color: perfil.meta === m ? '#FFFFFF' : '#65103B' }}>{m}</button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ ...card, padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span style={{ fontSize: 13, fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', color: '#ED1C2A' }}>{t_('idiomaApp')}</span>
            <div style={{ display: 'flex', gap: 10 }}>
              {([['pt', 'Português'], ['en', 'English'], ['es', 'Español']] as [Lang, string][]).map(([l, n]) => (
                <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} style={{ flex: 1, height: 50, borderRadius: 12, fontWeight: 700, fontSize: 16, border: `2px solid ${lang === l ? '#ED1C2A' : '#B5B1B1'}`, background: lang === l ? '#ED1C2A' : '#FFFFFF', color: lang === l ? '#FFFFFF' : '#65103B' }}>{n}</button>
              ))}
            </div>
            <span style={{ fontSize: 15, color: '#4A4344' }}>{t_('perguntasEsp')}</span>
          </div>
          <div style={{ ...card, padding: '18px 22px 6px' }}>
            <span style={{ fontSize: 13, fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', color: '#ED1C2A' }}>{t_('contaSec')}</span>
            <button onClick={a.guia} style={linha}>{t_('verGuia')}{seta}</button>
            {!confirmar ? (
              <button onClick={() => setConfirmar(true)} style={linha}>{t_('comecarZero')}<span style={{ fontSize: 14, fontWeight: 400, color: '#4A4344' }}>{t_('apagaProgresso')}</span>{seta}</button>
            ) : (
              <span style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', background: '#FBE7E5', borderRadius: 14, padding: '10px 12px', margin: '8px 0' }}>
                <span style={{ fontSize: 16, fontWeight: 600, color: '#961B29' }}>{t_('apagarTudo')}</span>
                <button onClick={async () => { await zerar(); setConfirmar(false); a.avisar(t_('zerado')); }} className="btn" style={{ height: 42, background: '#961B29', color: '#FFFFFF' }}>{t_('simApagar')}</button>
                <button onClick={() => setConfirmar(false)} className="btn btn-line" style={{ height: 42 }}>{t_('cancelar')}</button>
              </span>
            )}
            <a href={`/privacidad?lang=${lang}`} style={{ ...linha, textDecoration: 'none' }}>{t_('privacidade')}{seta}</a>
            <a href={`/terminos?lang=${lang}`} style={{ ...linha, textDecoration: 'none' }}>{t_('termos')}{seta}</a>
            <a href={`/soporte?lang=${lang}`} style={{ ...linha, textDecoration: 'none' }}>{t_('suporte')}{seta}</a>
            {modo === 'user' && (!excluir ? (
              <button onClick={() => setExcluir('pergunta')} style={{ ...linha, color: '#961B29' }}>{t_('excluirConta')}<span style={{ fontSize: 14, fontWeight: 400, color: '#4A4344' }}>{t_('excluirContaSub')}</span>{seta}</button>
            ) : (
              <span style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', background: '#FBE7E5', borderRadius: 14, padding: '10px 12px', margin: '8px 0' }}>
                <span style={{ fontSize: 16, fontWeight: 600, color: '#961B29' }}>{t_('excluirConfirma')}</span>
                <button onClick={excluirConta} disabled={excluir === 'excluindo'} className="btn" style={{ height: 42, background: '#961B29', color: '#FFFFFF' }}>{t_('simExcluir')}</button>
                <button onClick={() => setExcluir('')} disabled={excluir === 'excluindo'} className="btn btn-line" style={{ height: 42 }}>{t_('cancelar')}</button>
              </span>
            ))}
            <button onClick={sair} style={{ ...linha, borderBottom: 0, color: '#961B29' }}>{modo === 'user' ? t_('sairConta') : t_('sair')}{seta}</button>
          </div>
        </div>
      </div>
      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#4A4344' }}>{t_('rodape')} {t_('respDados')}</p>
    </>
  );
}

// ---------- PRIVACIDADE ----------
// O texto completo fica na página pública minacionalidad.es/privacidad (Legal.tsx); o endereço antigo leva para lá.
export function Privacidade(_: { a: Acoes }) {
  const { lang } = useApp();
  useEffect(() => { window.location.replace(`/privacidad?lang=${lang}`); }, [lang]);
  return null;
}

// ---------- COMPARTILHAR ----------
export function Compartilhar({ score, onFechar }: { score: number; onFechar: () => void }) {
  const t_ = useT();
  const texto = t_('shareTexto', { n: score, url: window.location.origin });
  return (
    <div className="modal-fundo" role="dialog" aria-modal="true" aria-label={t_('shareAria')} onClick={onFechar}>
      <div style={{ width: '100%', maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 14 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ background: '#FEBE10', borderRadius: 24, padding: '30px 26px', display: 'flex', flexDirection: 'column', gap: 12, color: '#65103B' }}>
          <Logo h={32} size={19} color="#65103B" tile />
          <span className="gs" style={{ fontWeight: 700, fontSize: 32, lineHeight: 1.1 }}>{t_('shareTitulo', { n: score })}</span>
          <span style={{ fontSize: 16 }}>{t_('shareSub', { h: window.location.host })}</span>
        </div>
        <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer" onClick={onFechar}
          style={{ height: 58, borderRadius: 16, background: '#1F8A4C', color: '#FFFFFF', fontWeight: 700, fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>{t_('abrirWa')}</a>
        <button onClick={onFechar} className="btn" style={{ height: 50, background: '#FFFFFF', color: '#65103B', fontWeight: 600 }}>{t_('agoraNao')}</button>
      </div>
    </div>
  );
}
