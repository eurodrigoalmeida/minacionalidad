// Telas internas: início, assuntos, pergunta, resultado, erros, evolução, cadastro, ajuda e conta.
import { useEffect, useState } from 'react';
import { ligado, useApp } from './store';
import { TX, type Lang } from './textos';
import {
  BY, EXP, L, NOTA_PASSA, SIM_SECONDS, calcular, eIbero, notaDaProva, hojeMadrid, nomePais, perguntaDoDia,
  type Resultado, type Sessao,
} from './logic';
import { entrarCom, supabase } from './supabase';
import { EmailForm } from './EmailForm';
import { temGoogleDireto, useGoogleLogin } from './GoogleBotao';
import { AppleIco, GoogleIco, Logo, Titulo } from './ui';

export type Acoes = {
  ir: (tela: string) => void;
  estudar: () => void;
  prova: () => void;
  assunto: (n: number) => void;
  revisarErros: () => void;
  dia: () => void;
  avisar: (m: string) => void;
  guia: () => void;
};

const card = { background: '#FFFFFF', borderRadius: 20, padding: 22 } as const;

function textoProva(dataProva: string, meta: number) {
  if (!dataProva) return { titulo: 'Quando é a sua prova?', sub: 'Clique aqui para colocar a data' };
  const dias = Math.round((Date.parse(dataProva) - Date.parse(hojeMadrid())) / 86400000);
  const titulo = dias > 1 ? `Faltam ${dias} dias para a prova` : dias === 1 ? 'A prova é amanhã!' : dias === 0 ? 'A prova é hoje. Boa sorte!' : 'Como foi a prova?';
  return { titulo, sub: `Sua meta: ${meta} perguntas por dia` };
}

// ---------- INÍCIO ----------
const TN = {
  pt: { titulo: 'Sua nota na última prova', semProva: 'Faça sua primeira prova de treino para ver sua nota.', primeira: 'Fazer a primeira prova', nova: 'Fazer nova prova', hoje: 'Prova feita hoje', ontem: 'Prova feita ontem', ha: 'Prova feita há {n} dias', desde: 'Pelo que você estudou desde então, hoje tiraria uns {n}.', velha: 'Sua nota pode ter mudado. Faça outra prova para atualizar.', folga: 'Na última prova você passou com folga!', limite: 'Na última prova você passou, mas no limite. Continue!', falta: 'Na última prova faltaram {n} acertos para passar.' },
  en: { titulo: 'Your score on your last test', semProva: 'Take your first practice test to see your score.', primeira: 'Take my first test', nova: 'Take a new test', hoje: 'Test taken today', ontem: 'Test taken yesterday', ha: 'Test taken {n} days ago', desde: 'Based on what you studied since, today you would get about {n}.', velha: 'Your score may have changed. Take another test to update it.', folga: 'You passed your last test comfortably!', limite: 'You passed your last test, but only just. Keep going!', falta: 'On your last test you were {n} correct answers short.' },
  es: { titulo: 'Tu nota en el último examen', semProva: 'Haz tu primer examen de práctica para ver tu nota.', primeira: 'Hacer el primer examen', nova: 'Hacer otro examen', hoje: 'Examen hecho hoy', ontem: 'Examen hecho ayer', ha: 'Examen hecho hace {n} días', desde: 'Por lo que estudiaste desde entonces, hoy sacarías unos {n}.', velha: 'Tu nota puede haber cambiado. Haz otro examen para actualizarla.', folga: '¡En el último examen aprobaste con holgura!', limite: 'En el último examen aprobaste, pero justo. ¡Sigue así!', falta: 'En el último examen te faltaron {n} aciertos para aprobar.' },
};

export function Inicio({ a }: { a: Acoes }) {
  const { lang, perfil, log, history, flags, modo } = useApp();
  const tx = TX[lang];
  const tn = TN[lang];
  const c = calcular(log);
  const comProva = ligado(flags, 'prova');
  const np = comProva ? notaDaProva(log, history) : null;
  // Sem prova de treino ligada, volta a mostrar a estimativa pelas respostas
  const nota = comProva ? np?.nota ?? null : c.temNota ? c.nota : null;
  const vazio = nota == null;
  const apto = !vazio && nota >= NOTA_PASSA;
  const [mF, mL, mX] = comProva ? [tn.folga, tn.limite, tn.falta] : [tx.msgFolga, tx.msgLimite, tx.msgFalta];
  const msg = vazio ? '' : nota >= 20 ? mF : apto ? mL : mX.replace('{n}', String(NOTA_PASSA - nota));
  const primeiro = perfil.nome.trim().split(' ')[0];
  const dia = perguntaDoDia();
  const pv = textoProva(perfil.dataProva, perfil.meta);
  let hoje = '';
  try { hoje = new Intl.DateTimeFormat(lang === 'pt' ? 'pt-BR' : lang, { timeZone: 'Europe/Madrid', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()); hoje = hoje.charAt(0).toUpperCase() + hoje.slice(1); } catch { /* */ }
  const quando = np ? (np.dias <= 0 ? tn.hoje : np.dias === 1 ? tn.ontem : tn.ha.replace('{n}', String(np.dias))) : '';
  const mostrarEstimativa = !!np && np.depois > 0 && c.temNota && c.nota !== np.nota;

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 16, color: '#4A4344' }}>{hoje}</span>
        <h1 style={{ fontSize: 40, lineHeight: 1.1 }}>{primeiro ? `${tx.ola}, ${primeiro}!` : `${tx.ola}!`}</h1>
      </div>

      <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))' }}>
        <div style={{ background: '#65103B', color: '#FFFFFF', borderRadius: 24, padding: 28, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: 10 }}>
            <span style={{ fontSize: 17, color: '#F2E3EB' }}>{comProva ? tn.titulo : tx.nota}</span>
            {!vazio && <span style={{ fontSize: 16, fontWeight: 800, letterSpacing: 0.5, padding: '6px 12px', borderRadius: 99, border: `2px solid ${apto ? '#FEBE10' : '#FFFFFF'}`, background: apto ? '#FEBE10' : 'transparent', color: apto ? '#65103B' : '#FFFFFF', whiteSpace: 'nowrap' }}>{apto ? '✓ APTO' : 'NO APTO'}</span>}
          </span>
          <span className="gs" data-tour="nota" style={{ fontSize: 72, fontWeight: 700, lineHeight: 1 }}>{vazio ? '–' : nota}<span style={{ fontSize: 28, color: '#E7C9D8' }}> {tx.de25}</span></span>
          <span style={{ display: 'block', position: 'relative', width: '100%', height: 14, background: 'rgba(255,255,255,0.22)', borderRadius: 99 }}>
            <span style={{ display: 'block', height: '100%', borderRadius: 99, background: '#FEBE10', width: `${vazio ? 0 : Math.round((nota / 25) * 100)}%` }} />
            <span style={{ position: 'absolute', left: '60%', top: -5, width: 3, height: 24, background: '#FFFFFF', borderRadius: 2 }} />
          </span>
          <span style={{ fontSize: 14, color: '#E7C9D8' }}>{tx.linha}{np && ` ${quando}.`}</span>
          <span style={{ fontSize: 19, fontWeight: 600, lineHeight: 1.4 }}>{vazio ? (comProva ? tn.semProva : 'Responda algumas perguntas e a gente calcula a sua nota.') : msg}</span>
          {mostrarEstimativa && <span style={{ fontSize: 15, color: '#F2E3EB', lineHeight: 1.45, background: 'rgba(255,255,255,0.1)', borderRadius: 12, padding: '10px 12px' }}>{tn.desde.replace('{n}', String(c.nota))}</span>}
          {np?.refazer && !mostrarEstimativa && <span style={{ fontSize: 15, color: '#F2E3EB' }}>{tn.velha}</span>}
          <span style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap', marginTop: 2 }}>
            {comProva && (
              <button onClick={a.prova} className={vazio || np?.refazer ? 'btn btn-yellow' : 'btn'} style={vazio || np?.refazer ? { height: 48, fontSize: 16 } : { height: 48, fontSize: 16, background: 'transparent', color: '#FFFFFF', border: '2px solid rgba(255,255,255,0.6)' }}>
                {vazio ? tn.primeira : tn.nova}
              </button>
            )}
            {ligado(flags, 'evolucao') && !vazio && <button onClick={() => a.ir('evolucao')} style={{ border: 0, background: 'transparent', color: '#FFFFFF', padding: 0, fontSize: 15, fontWeight: 600, textDecoration: 'underline' }}>{tx.verEvol}</button>}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {ligado(flags, 'estudar') && (
            <button className="card-btn" onClick={a.estudar} style={{ flex: 1, textAlign: 'left', border: 0, borderRadius: 24, background: '#ED1C2A', color: '#FFFFFF', padding: 24, display: 'flex', gap: 18, alignItems: 'center' }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 19V5" /></svg>
              <span><span style={{ display: 'block', fontSize: 24, fontWeight: 700 }}>{tx.estudar}</span><span style={{ display: 'block', fontSize: 16, marginTop: 4 }}>{tx.estudarSub}</span></span>
            </button>
          )}
          {ligado(flags, 'prova') && (
            <button className="card-btn" onClick={a.prova} style={{ flex: 1, textAlign: 'left', border: '2px solid #65103B', borderRadius: 24, background: '#FFFFFF', color: '#65103B', padding: 24, display: 'flex', gap: 18, alignItems: 'center' }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#65103B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M9 2h6" /></svg>
              <span><span style={{ display: 'block', fontSize: 24, fontWeight: 700 }}>{tx.prova}</span><span style={{ display: 'block', fontSize: 16, marginTop: 4, color: '#4A4344' }}>{tx.provaSub}</span></span>
            </button>
          )}
        </div>
      </div>

      <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }}>
        <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#8a6400' }}>{tx.dia}</div>
          <div lang="es" style={{ fontSize: 19, fontWeight: 600, lineHeight: 1.4, flex: 1 }}>{dia[1]}</div>
          <button onClick={a.dia} className="btn" style={{ border: '2px solid #65103B', background: '#FFFFFF', color: '#65103B' }}>{tx.responder}</button>
        </div>
        <button className="card-btn" onClick={() => a.ir('conta')} style={{ ...card, textAlign: 'left', border: 0, display: 'flex', flexDirection: 'column', gap: 12, color: '#65103B' }}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#65103B" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
          <span style={{ fontSize: 20, fontWeight: 700 }}>{pv.titulo}</span>
          <span style={{ fontSize: 16, color: '#4A4344' }}>{pv.sub}</span>
        </button>
        {ligado(flags, 'erros') && (
          <button className="card-btn" onClick={() => a.ir('erros')} style={{ ...card, textAlign: 'left', border: 0, display: 'flex', flexDirection: 'column', gap: 12, color: '#65103B' }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#961B29" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 17h0" /></svg>
            <span style={{ fontSize: 20, fontWeight: 700 }}>{tx.erros}</span>
            <span style={{ fontSize: 16, color: '#4A4344' }}>{c.errIds.length} {tx.paraRevisar}</span>
          </button>
        )}
      </div>

      {ligado(flags, 'assuntos') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
            <h2 style={{ fontSize: 26 }}>{tx.assunto}</h2>
            <button onClick={() => a.ir('assuntos')} style={{ border: 0, background: 'transparent', color: '#65103B', fontSize: 16, fontWeight: 600, textDecoration: 'underline' }}>Ver todos</button>
          </div>
          <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
            {c.tarefas.map((t) => (
              <button key={t.n} className="card-btn" onClick={() => a.assunto(t.n)} style={{ textAlign: 'left', border: 0, background: '#FFFFFF', borderRadius: 18, padding: 18, display: 'flex', flexDirection: 'column', gap: 10, color: '#65103B' }}>
                <span style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.25 }}>{t.curto}</span>
                <span style={{ alignSelf: 'flex-start', fontSize: 13, fontWeight: 700, padding: '4px 10px', borderRadius: 99, background: t.tagBg, color: t.tagColor }}>{t.tag}</span>
                <span style={{ display: 'block', width: '100%', height: 8, background: '#F0EFEF', borderRadius: 99, overflow: 'hidden' }}><span style={{ display: 'block', height: '100%', background: '#65103B', borderRadius: 99, width: `${t.cov}%` }} /></span>
                <span style={{ fontSize: 14, color: '#4A4344' }}>{t.seen} de {t.total} perguntas vistas</span>
              </button>
            ))}
          </div>
        </div>
      )}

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
  const { log } = useApp();
  const c = calcular(log);
  return (
    <>
      <Titulo sub="A prova tem perguntas destes 5 assuntos. Escolha um para treinar 10 perguntas.">Estudar por assunto</Titulo>
      <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
        {c.tarefas.map((t) => (
          <button key={t.n} className="card-btn" onClick={() => a.assunto(t.n)} style={{ textAlign: 'left', border: 0, background: '#FFFFFF', borderRadius: 20, padding: 24, display: 'flex', flexDirection: 'column', gap: 12, color: '#65103B' }}>
            <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: 8 }}>
              <span style={{ fontSize: 22, fontWeight: 700 }}>{t.curto}</span>
              <span style={{ flex: 'none', fontSize: 14, fontWeight: 700, padding: '4px 10px', borderRadius: 99, background: t.tagBg, color: t.tagColor }}>{t.tag}</span>
            </span>
            <span style={{ fontSize: 16, color: '#4A4344' }}>{t.desc}</span>
            <span style={{ display: 'block', width: '100%', height: 10, background: '#F0EFEF', borderRadius: 99, overflow: 'hidden' }}><span style={{ display: 'block', height: '100%', background: '#65103B', borderRadius: 99, width: `${t.cov}%` }} /></span>
            <span style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontSize: 15, color: '#4A4344' }}><span>Você já viu {t.seen} de {t.total} perguntas</span><span style={{ fontWeight: 700, color: '#ED1C2A' }}>Treinar</span></span>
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
  const [agora, setAgora] = useState(Date.now());
  const sim = s.mode === 'simulado';
  useEffect(() => {
    if (!sim) return;
    const iv = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(iv);
  }, [sim]);
  const rest = Math.max(0, SIM_SECONDS - Math.floor((agora - s.start) / 1000));
  useEffect(() => { if (sim && rest <= 0) onFim(); }, [sim, rest, onFim]);
  useEffect(() => () => { try { window.speechSynthesis.cancel(); } catch { /* */ } }, []);

  const id = s.ids[s.i]; const q = BY[id]; const escolhida = s.ans[id];
  const respondida = escolhida != null; const revela = !sim && respondida; const ultima = s.i === s.ids.length - 1; const acertou = escolhida === q[3];
  const nRes = s.ids.filter((x) => s.ans[x] != null).length;

  function responder(k: number) {
    if (!sim && respondida) return;
    setS({ ...s, ans: { ...s.ans, [id]: k } });
    if (!sim) onResposta(id, k === q[3]);
  }
  function proxima() {
    try { window.speechSynthesis.cancel(); } catch { /* */ }
    if (!ultima) setS({ ...s, i: s.i + 1 }); else onFim();
  }
  function ouvir() {
    const texto = q[1].replace(/…/g, '...') + '. ' + q[2].map((o, k) => `${L[k]}. ${o}`).join(' ');
    try {
      const synth = window.speechSynthesis; synth.cancel();
      const u = new SpeechSynthesisUtterance(texto); u.lang = 'es-ES'; u.rate = 0.85; synth.speak(u);
    } catch { a.avisar('Seu navegador não consegue ler em voz alta.'); }
  }
  const proxOk = sim || respondida;

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 17, fontWeight: 600, color: '#4A4344' }}>{s.title} · Pergunta {s.i + 1} de {s.ids.length}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {sim && <span style={{ fontSize: 18, fontWeight: 700, color: rest < 300 ? '#961B29' : '#65103B' }}>Tempo: {Math.floor(rest / 60)}:{String(rest % 60).padStart(2, '0')}</span>}
          <button onClick={() => a.ir('inicio')} className="btn btn-line" style={{ height: 44, fontSize: 16, fontWeight: 600 }}>Sair</button>
        </span>
      </div>
      <div style={{ height: 8, background: '#E2E0E0', borderRadius: 99, overflow: 'hidden' }}><div style={{ height: '100%', background: '#65103B', width: `${Math.round(((s.i + (respondida ? 1 : 0)) / s.ids.length) * 100)}%` }} /></div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
        <div style={{ flex: '999 1 520px', minWidth: 0, background: '#FFFFFF', borderRadius: 24, padding: 'clamp(20px, 3vw, 32px)', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 20, flexWrap: 'wrap' }}>
            <h2 lang="es" style={{ fontFamily: 'Inter, system-ui, sans-serif', fontSize: 'clamp(22px, 2.4vw, 28px)', lineHeight: 1.35, fontWeight: 700, flex: '1 1 300px' }}>{q[1]}</h2>
            <button onClick={ouvir} style={{ flex: 'none', height: 46, padding: '0 18px', borderRadius: 99, border: '2px solid #65103B', background: '#FFFFFF', color: '#65103B', fontWeight: 700, fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#65103B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></svg>Ouvir
            </button>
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
              <div style={{ fontWeight: 700, fontSize: 22, color: acertou ? '#1F8A4C' : '#961B29' }}>{acertou ? 'Acertou!' : 'Errou'}</div>
              <div style={{ fontSize: 17 }}>A certa é: <strong lang="es">{L[q[3]]}) {q[2][q[3]]}</strong></div>
              {EXP[String(id)] && (
                <>
                  <div style={{ fontSize: 17, lineHeight: 1.55, color: '#4A4344' }}>
                    <strong style={{ display: 'block', fontSize: 15, color: '#65103B', marginBottom: 2 }}>Por quê</strong>{EXP[String(id)].p}
                  </div>
                  <div style={{ fontSize: 16, lineHeight: 1.5, color: '#65103B', background: 'rgba(255,255,255,0.7)', borderRadius: 12, padding: '10px 14px', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#B08000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', marginTop: 2 }}><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z" /></svg>
                    <span><strong>Para lembrar:</strong> {EXP[String(id)].l}</span>
                  </div>
                </>
              )}
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
            {sim && s.i > 0 && <button onClick={() => setS({ ...s, i: s.i - 1 })} className="btn btn-line" style={{ height: 56 }}>Voltar</button>}
            <button onClick={proxima} disabled={!proxOk} className="btn" style={{ height: 56, padding: '0 36px', background: !proxOk ? '#E2E0E0' : sim && ultima ? '#FEBE10' : '#65103B', color: !proxOk ? '#6E6868' : sim && ultima ? '#65103B' : '#FFFFFF' }}>
              {sim ? (ultima ? 'Terminar a prova' : 'Próxima') : (ultima ? 'Ver meu resultado' : 'Próxima')}
            </button>
          </div>
        </div>

        {sim && (
          <aside style={{ flex: '1 1 280px', maxWidth: 340, background: '#FFFFFF', borderRadius: 24, padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 18 }}>Perguntas da prova</div>
            <div style={{ fontSize: 15, color: '#4A4344' }}>Você já respondeu {nRes} de 25. Clique num número para voltar a ele.</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 8 }}>
              {s.ids.map((x, k) => {
                const feita = s.ans[x] != null; const cur = k === s.i;
                return <button key={x} onClick={() => setS({ ...s, i: k })} aria-label={`Pergunta ${k + 1}`} aria-current={cur ? 'step' : undefined}
                  style={{ height: 44, borderRadius: 10, fontSize: 15, fontWeight: 700, border: `2px solid ${cur ? '#FEBE10' : feita ? '#65103B' : '#B5B1B1'}`, background: feita ? '#65103B' : '#FFFFFF', color: feita ? '#FFFFFF' : '#65103B' }}>{k + 1}</button>;
              })}
            </div>
            <button onClick={onFim} className="btn btn-yellow">Terminar a prova</button>
          </aside>
        )}
      </div>
    </>
  );
}

// ---------- RESULTADO ----------
export function ResultadoTela({ r, a, onShare }: { r: Resultado; a: Acoes; onShare: () => void }) {
  const { modo } = useApp();
  const sim = r.mode === 'simulado'; const passou = r.score >= NOTA_PASSA;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
      <div style={{ flex: '1 1 360px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ borderRadius: 24, padding: '40px 28px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center', background: sim ? (passou ? '#1F8A4C' : '#961B29') : '#65103B', color: '#FFFFFF' }}>
          <span className="gs" style={{ fontSize: 42, fontWeight: 700, lineHeight: 1.1 }}>{sim ? (passou ? 'Você passou!' : 'Ainda não passou') : r.score === r.n ? 'Acertou tudo!' : 'Muito bem!'}</span>
          <span style={{ fontSize: 24, fontWeight: 600 }}>Acertou {r.score} de {r.n}</span>
          <span style={{ fontSize: 17, color: '#F2E3EB', lineHeight: 1.5 }}>{sim ? (passou ? 'Na prova de verdade, com 15 acertos você já passa.' : 'Para passar precisa acertar 15. Continue estudando, você chega lá.') : 'Cada dia de estudo deixa você mais perto.'}</span>
        </div>
        {sim && (
          <button onClick={onShare} className="btn" style={{ height: 58, background: '#1F8A4C', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 21l1.6-4.8A8.5 8.5 0 1 1 8 19.6z" /></svg>Mandar no WhatsApp
          </button>
        )}
        {modo === 'guest' && (
          <div style={{ background: '#65103B', color: '#FFFFFF', borderRadius: 20, padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 20 }}>Guarde esse resultado</div>
            <div style={{ fontSize: 16, color: '#F2E3EB', lineHeight: 1.5 }}>Assim você não perde nada e continua de onde parou, no computador ou no celular.</div>
            <button onClick={() => a.ir('cadastro')} className="btn btn-yellow">Guardar meu progresso</button>
          </div>
        )}
        <button onClick={() => a.ir('inicio')} className="btn btn-line" style={{ height: 56 }}>Voltar ao início</button>
      </div>
      <div style={{ flex: '1.4 1 420px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {r.wrong.length > 0 && (
          <>
            <h2 style={{ fontSize: 26 }}>O que você errou</h2>
            {r.wrong.map((w) => (
              <div key={w.id} style={{ background: '#FFFFFF', borderRadius: 16, padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div lang="es" style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.4 }}>{w.q}</div>
                <div style={{ fontSize: 16, color: '#961B29' }}>Você marcou: <span lang="es">{w.yours}</span></div>
                <div style={{ fontSize: 16, color: '#1F8A4C' }}>A certa é: <strong lang="es">{w.right}</strong></div>
              </div>
            ))}
            <div style={{ fontSize: 15, color: '#4A4344' }}>Essas perguntas vão para "Meus erros".</div>
          </>
        )}
      </div>
    </div>
  );
}

// ---------- ERROS ----------
export function Erros({ a }: { a: Acoes }) {
  const { log } = useApp();
  const c = calcular(log);
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <Titulo sub="Quando você acerta, a pergunta sai daqui.">Meus erros</Titulo>
        {c.errIds.length > 0 && <button onClick={a.revisarErros} className="btn btn-yellow" style={{ height: 56 }}>Revisar agora</button>}
      </div>
      {c.errIds.length ? (
        <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 14 }}>
          {c.errIds.slice(0, 60).map((id) => <div key={id} lang="es" style={{ background: '#FFFFFF', borderRadius: 16, padding: 18, fontSize: 17, fontWeight: 600, lineHeight: 1.4 }}>{BY[id][1]}</div>)}
        </div>
      ) : (
        <div style={{ background: '#E3F3E9', borderRadius: 18, padding: 28, textAlign: 'center', fontSize: 19, fontWeight: 700, color: '#1F8A4C' }}>Nenhum erro para revisar. Muito bem!</div>
      )}
    </>
  );
}

// ---------- EVOLUÇÃO ----------
export function Evolucao({ a }: { a: Acoes }) {
  const { log, history, lang } = useApp();
  const c = calcular(log);
  const ult = history.slice(-6);
  return (
    <>
      <h1 style={{ fontSize: 36 }}>Minha evolução</h1>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <div style={{ ...card, flex: '1.3 1 420px', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ fontWeight: 700, fontSize: 20 }}>Suas provas de treino</div>
            <div style={{ fontSize: 15, color: '#4A4344' }}>Nota hoje: <strong style={{ color: '#65103B' }}>{c.temNota ? `${c.nota} ${TX[lang].de25}` : '–'}</strong></div>
          </div>
          {ult.length ? (
            <>
              <div style={{ position: 'relative', height: 180, display: 'flex', alignItems: 'flex-end', gap: 20, borderBottom: '2px solid #E2E0E0', padding: '0 8px' }}>
                <div style={{ position: 'absolute', left: 0, right: 0, bottom: 96, borderTop: '2px dashed #1F8A4C' }} />
                <span style={{ position: 'absolute', right: 0, bottom: 100, fontSize: 13, fontWeight: 700, color: '#1F8A4C', background: '#FFFFFF', padding: '0 4px' }}>passa com 15</span>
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
              <div style={{ fontSize: 17, color: '#4A4344' }}>Faça sua primeira prova de treino para ver aqui.</div>
              <button onClick={a.prova} className="btn btn-maroon">Fazer a prova de treino</button>
            </div>
          )}
        </div>
        <div style={{ flex: '1 1 340px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ ...card, padding: 24, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ fontWeight: 700, fontSize: 20, marginBottom: 8 }}>Como você está em cada assunto</div>
            {c.tarefas.map((t) => (
              <div key={t.n} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '12px 0', borderBottom: '1px solid #F0EFEF' }}>
                <span style={{ fontSize: 17, fontWeight: 600 }}>{t.curto}</span>
                <span style={{ flex: 'none', fontSize: 14, fontWeight: 700, padding: '5px 12px', borderRadius: 99, background: t.tagBg, color: t.tagColor }}>{t.tag}</span>
              </div>
            ))}
          </div>
          {c.weak && (
            <div style={{ background: '#FFF4D2', borderRadius: 20, padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 17, lineHeight: 1.5 }}>Dica: estude mais <strong>{c.weak.curto}</strong>.</div>
              <button onClick={() => a.assunto(c.weak!.n)} className="btn btn-maroon">Estudar {c.weak.curto}</button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// ---------- QUALIFICAÇÃO (cadastro e ajuda) ----------
const QUAL = [
  { key: 'tempo', label: 'Há quanto tempo você mora na Espanha?', opts: ['Ainda não moro aqui', 'Menos de 2 anos', 'Mais de 2 anos'] },
  { key: 'dele', label: 'Você já fez a prova de espanhol (DELE A2)?', opts: ['Sim', 'Ainda não', 'Não sei o que é'] },
];
function Qualificacao({ qual, setQual }: { qual: Record<string, string>; setQual: (q: Record<string, string>) => void }) {
  return (
    <>
      {QUAL.map((g) => (
        <div key={g.key} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 16, fontWeight: 600 }}>{g.label}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {g.opts.map((o) => {
              const on = qual[g.key] === o;
              return <button key={o} type="button" aria-pressed={on} onClick={() => setQual({ ...qual, [g.key]: o })} style={{ height: 48, padding: '0 18px', borderRadius: 12, fontSize: 16, fontWeight: 600, border: `2px solid ${on ? '#65103B' : '#B5B1B1'}`, background: on ? '#65103B' : '#FFFFFF', color: on ? '#FFFFFF' : '#65103B' }}>{o}</button>;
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
    p_tempo_espanha: d.qual.tempo || null, p_dele: d.qual.dele || null, p_nota: d.nota, p_idioma: d.idioma, p_consentimento: true,
  });
  if (error) throw new Error(error.message);
}

// ---------- CADASTRO (guardar progresso) ----------
export function Cadastro({ a }: { a: Acoes }) {
  const { modo, perfil, log, lang, email, flags } = useApp();
  const [wa, setWa] = useState('');
  const [qual, setQual] = useState<Record<string, string>>({});
  const [aceito, setAceito] = useState(false);
  const entrar = (p: 'google' | 'apple') => entrarCom(p).catch(() => a.avisar('Não deu para entrar agora. Tente de novo ou use o e-mail.'));
  const entrarGoogle = useGoogleLogin(ligado(flags, 'login_google') && temGoogleDireto(), () => a.avisar('Não deu para entrar com o Google. Tente de novo ou use o e-mail.'));
  const google = () => (temGoogleDireto() ? entrarGoogle() : entrar('google'));
  const sociais = ligado(flags, 'login_apple') || ligado(flags, 'login_google');

  async function depoisDaConta() {
    if (wa.trim() && aceito) {
      try { await enviarLead('cadastro', { nome: perfil.nome, whatsapp: wa, email: '', nac: perfil.nac, qual, nota: calcular(log).temNota ? calcular(log).nota : null, idioma: lang }); } catch { /* lead é opcional aqui */ }
    }
    a.avisar('Pronto, seu progresso está guardado!');
    a.ir('inicio');
  }

  if (modo === 'user') {
    return (
      <>
        <Titulo>Seu progresso já está guardado</Titulo>
        <div style={{ ...card, fontSize: 17 }}>Você entrou com <strong>{email}</strong>. Tudo o que você estuda fica salvo na sua conta.</div>
        <button onClick={() => a.ir('inicio')} className="btn btn-maroon" style={{ alignSelf: 'flex-start' }}>Voltar ao início</button>
      </>
    );
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'stretch' }}>
      <div style={{ flex: '1 1 300px', background: '#65103B', color: '#FFFFFF', borderRadius: 24, padding: 32, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <h1 style={{ fontSize: 34, lineHeight: 1.15 }}>Guardar meu progresso</h1>
        {['Continue no computador ou no celular, de onde parou.', 'Seus erros e suas provas de treino ficam guardados.', 'Continua grátis. Não pedimos cartão.'].map((t) => (
          <div key={t} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', fontSize: 17, lineHeight: 1.5 }}><span style={{ color: '#FEBE10', fontWeight: 800 }}>✓</span>{t}</div>
        ))}
      </div>
      <div style={{ flex: '1.3 1 420px', ...card, padding: 32, display: 'flex', flexDirection: 'column', gap: 18 }}>
        {sociais && (
          <>
            <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              {ligado(flags, 'login_apple') && <button onClick={() => entrar('apple')} className="btn" style={{ height: 56, background: '#000', color: '#FFF', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}><AppleIco c="#FFF" />Entrar com Apple</button>}
              {ligado(flags, 'login_google') && (<button onClick={google} className="btn btn-line" style={{ height: 56, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}><GoogleIco />Entrar com Google</button>)}
            </div>
            <div style={{ textAlign: 'center', fontSize: 15, color: '#4A4344' }}>ou com o seu e-mail:</div>
          </>
        )}
        <label className="rot" style={{ fontSize: 16 }}>Seu WhatsApp (opcional)
          <input className="campo" type="tel" inputMode="tel" placeholder="+34 600 000 000" value={wa} onChange={(e) => setWa(e.target.value)} />
        </label>
        {wa.trim() && (
          <>
            <Qualificacao qual={qual} setQual={setQual} />
            <label style={{ display: 'flex', gap: 12, alignItems: 'flex-start', fontSize: 15, lineHeight: 1.5, color: '#4A4344' }}><input type="checkbox" checked={aceito} onChange={(e) => setAceito(e.target.checked)} style={{ width: 22, height: 22, margin: 0, flex: 'none' }} />Aceito que um especialista em nacionalidade fale comigo pelo WhatsApp.</label>
          </>
        )}
        <EmailForm onPronto={depoisDaConta} />
        <a href="#/privacidade" style={{ fontSize: 15 }}>Política de privacidade</a>
      </div>
    </div>
  );
}

// ---------- QUERO AJUDA ----------
export function Ajuda({ a }: { a: Acoes }) {
  const { perfil, log, lang, email, salvarPerfil } = useApp();
  const c = calcular(log);
  const nac = perfil.nac;
  const ibero = !nac || eIbero(nac);
  const [nome, setNome] = useState(perfil.nome);
  const [wa, setWa] = useState('');
  const [qual, setQual] = useState<Record<string, string>>({});
  const [aceito, setAceito] = useState(false);
  const [estado, setEstado] = useState<'form' | 'enviando' | 'ok'>('form');
  const [erro, setErro] = useState('');
  const prazo = nac
    ? ibero ? `Com a sua nacionalidade (${nomePais(nac, lang)}), dá para pedir a nacionalidade espanhola depois de 2 anos morando legalmente na Espanha.`
      : `Com a sua nacionalidade (${nomePais(nac, lang)}), o pedido normalmente exige 10 anos morando legalmente na Espanha.`
    : 'Brasileiros e outros ibero-americanos podem pedir a nacionalidade espanhola depois de 2 anos morando legalmente na Espanha.';
  const ok = { icon: '✓', bg: '#E3F3E9', color: '#1F8A4C' }; const pend = { icon: '?', bg: '#F0EFEF', color: '#4A4344' };
  const check = [
    { t: 'Passar na prova CCSE', ...(c.readiness >= 60 ? ok : pend) },
    { t: 'Passar na prova de espanhol (DELE A2)', ...(qual.dele === 'Sim' ? ok : pend) },
    { t: `Morar ${ibero ? '2' : '10'} anos legalmente na Espanha`, ...(qual.tempo === 'Mais de 2 anos' ? ok : pend) },
    { t: 'Documentos do seu país (antecedentes e certidão de nascimento)', ...pend },
  ];

  async function enviar() {
    setErro('');
    if (nome.trim().length < 2) { setErro('Escreva o seu nome.'); return; }
    if (wa.replace(/[^0-9]/g, '').length < 6) { setErro('Confira o número de WhatsApp, com o código do país.'); return; }
    if (!aceito) { setErro('Marque a caixa para a gente poder falar com você.'); return; }
    setEstado('enviando');
    try {
      await enviarLead('ajuda', { nome: nome.trim(), whatsapp: wa, email, nac, qual, nota: c.temNota ? c.nota : null, idioma: lang });
      if (!perfil.nome) salvarPerfil({ nome: nome.trim() });
      setEstado('ok');
    } catch (e) {
      setErro((e as Error).message.includes('muitos') ? 'Você já mandou vários pedidos hoje. A gente vai te chamar!' : 'Não conseguimos enviar agora. Tente de novo em alguns minutos.');
      setEstado('form');
    }
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
      <div style={{ flex: '1 1 380px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <h1 style={{ fontSize: 36, lineHeight: 1.15 }}>{c.readiness >= 80 ? 'Você está pronto para a prova. E o resto?' : 'A prova é só uma parte da nacionalidade'}</h1>
        <p style={{ margin: 0, fontSize: 18, lineHeight: 1.6, color: '#4A4344' }}>{prazo}</p>
        {estado === 'ok' ? (
          <div role="status" style={{ background: '#E3F3E9', borderRadius: 18, padding: 22, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontWeight: 700, color: '#1F8A4C', fontSize: 20 }}>Pronto!</div>
            <div style={{ fontSize: 17, color: '#4A4344', lineHeight: 1.5 }}>Vamos te chamar no WhatsApp. Enquanto isso, continue estudando.</div>
            <button onClick={() => a.ir('inicio')} className="btn btn-maroon" style={{ alignSelf: 'flex-start', marginTop: 6 }}>Voltar a estudar</button>
          </div>
        ) : (
          <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 19 }}>Quero ajuda de um especialista</div>
            <label className="rot" style={{ fontSize: 16 }}>Seu nome<input className="campo" value={nome} onChange={(e) => setNome(e.target.value)} /></label>
            <label className="rot" style={{ fontSize: 16 }}>Seu WhatsApp<input className="campo" type="tel" inputMode="tel" placeholder="+34 600 000 000" value={wa} onChange={(e) => setWa(e.target.value)} /></label>
            <Qualificacao qual={qual} setQual={setQual} />
            <label style={{ display: 'flex', gap: 12, alignItems: 'flex-start', fontSize: 15, lineHeight: 1.5, color: '#4A4344' }}><input type="checkbox" checked={aceito} onChange={(e) => setAceito(e.target.checked)} style={{ width: 22, height: 22, margin: 0, flex: 'none' }} />Aceito que um especialista em nacionalidade fale comigo pelo WhatsApp.</label>
            {erro && <div role="alert" style={{ background: '#FBE7E5', color: '#961B29', borderRadius: 12, padding: '12px 14px', fontSize: 16, fontWeight: 600 }}>{erro}</div>}
            <button onClick={enviar} disabled={estado === 'enviando'} className="btn btn-yellow" style={{ height: 60, fontSize: 19 }}>{estado === 'enviando' ? 'Enviando...' : 'Quero ajuda'}</button>
            <p style={{ margin: 0, fontSize: 15, color: '#4A4344' }}>Um especialista fala com você pelo WhatsApp.</p>
          </div>
        )}
      </div>
      <div style={{ flex: '1 1 380px', background: '#FFFFFF', borderRadius: 22, padding: '10px 24px' }}>
        <div style={{ fontWeight: 700, fontSize: 18, padding: '16px 0 6px' }}>O que precisa para a nacionalidade</div>
        {check.map((x) => (
          <div key={x.t} style={{ display: 'flex', gap: 14, alignItems: 'center', padding: '16px 0', borderBottom: '1px solid #F0EFEF' }}>
            <span style={{ width: 34, height: 34, flex: 'none', borderRadius: 99, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700, background: x.bg, color: x.color }}>{x.icon}</span>
            <span style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.35 }}>{x.t}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- CONTA ----------
export function Conta({ a }: { a: Acoes }) {
  const { perfil, lang, setLang, salvarPerfil, modo, email, zerar, sair } = useApp();
  const nome = perfil.nome.trim();
  const [confirmar, setConfirmar] = useState(false);
  return (
    <>
      <h1 style={{ fontSize: 36 }}>Minha conta</h1>
      <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
        <div style={{ ...card, padding: 24, display: 'flex', gap: 16, alignItems: 'center' }}>
          <span className="gs" style={{ width: 60, height: 60, flex: 'none', borderRadius: 99, background: '#65103B', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 26 }}>{nome ? nome[0].toUpperCase() : 'V'}</span>
          <span style={{ minWidth: 0 }}>
            <span style={{ display: 'block', fontWeight: 700, fontSize: 20 }}>{nome || 'Visitante'}</span>
            <span style={{ display: 'block', fontSize: 15, color: '#4A4344', marginTop: 2, overflowWrap: 'anywhere' }}>{modo === 'user' ? email : 'Progresso só neste navegador'}</span>
            <span style={{ display: 'block', fontSize: 15, color: '#4A4344', marginTop: 2 }}>Nacionalidade: {perfil.nac ? nomePais(perfil.nac, lang) : 'Não informada'} · <button onClick={() => a.ir('dados')} style={{ border: 0, background: 'transparent', padding: 0, color: '#65103B', textDecoration: 'underline', fontSize: 15 }}>mudar</button></span>
          </span>
        </div>
        <div style={{ ...card, padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontWeight: 700, fontSize: 18 }}>Idioma do app</div>
          <div style={{ display: 'flex', gap: 10 }}>
            {([['pt', 'Português'], ['en', 'English'], ['es', 'Español']] as [Lang, string][]).map(([l, n]) => (
              <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} style={{ flex: 1, height: 50, borderRadius: 12, fontWeight: 700, fontSize: 16, border: `2px solid ${lang === l ? '#65103B' : '#B5B1B1'}`, background: lang === l ? '#65103B' : '#FFFFFF', color: lang === l ? '#FFFFFF' : '#65103B' }}>{n}</button>
            ))}
          </div>
        </div>
        <label style={{ ...card, padding: 24, display: 'flex', flexDirection: 'column', gap: 10, fontWeight: 700, fontSize: 18 }}>Quando é a sua prova?
          <input className="campo" type="date" value={perfil.dataProva} onChange={(e) => salvarPerfil({ dataProva: e.target.value })} style={{ fontSize: 17 }} />
          <span style={{ fontWeight: 400, fontSize: 15, color: '#4A4344' }}>A gente mostra quantos dias faltam.</span>
        </label>
        <div style={{ ...card, padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontWeight: 700, fontSize: 18 }}>Quantas perguntas por dia?</div>
          <div style={{ display: 'flex', gap: 10 }}>
            {[10, 20, 30].map((m) => (
              <button key={m} onClick={() => salvarPerfil({ meta: m })} aria-pressed={perfil.meta === m} style={{ flex: 1, height: 52, borderRadius: 12, fontWeight: 700, fontSize: 19, border: `2px solid ${perfil.meta === m ? '#65103B' : '#B5B1B1'}`, background: perfil.meta === m ? '#65103B' : '#FFFFFF', color: perfil.meta === m ? '#FFFFFF' : '#65103B' }}>{m}</button>
            ))}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        {modo === 'guest' && <button onClick={() => a.ir('cadastro')} className="btn btn-maroon">Guardar meu progresso</button>}
        <button onClick={a.guia} className="btn btn-line">Ver o guia de novo</button>
        {!confirmar ? (
          <button onClick={() => setConfirmar(true)} className="btn btn-line">Começar do zero</button>
        ) : (
          <span style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', background: '#FBE7E5', borderRadius: 14, padding: '8px 12px' }}>
            <span style={{ fontSize: 16, fontWeight: 600, color: '#961B29' }}>Apagar todas as respostas e provas?</span>
            <button onClick={async () => { await zerar(); setConfirmar(false); a.avisar('Tudo zerado. Bora começar!'); }} className="btn" style={{ height: 42, background: '#961B29', color: '#FFFFFF' }}>Sim, apagar</button>
            <button onClick={() => setConfirmar(false)} className="btn btn-line" style={{ height: 42 }}>Cancelar</button>
          </span>
        )}
        <button onClick={sair} className="btn btn-line">{modo === 'user' ? 'Sair da conta' : 'Sair'}</button>
        <a href="#/privacidade" style={{ fontSize: 16 }}>Política de privacidade</a>
      </div>
      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#4A4344' }}>App independente, sem vínculo com o Instituto Cervantes. As perguntas seguem o manual oficial da prova CCSE. Responsável pelos dados: [RESPONSÁVEL PELOS DADOS].</p>
    </>
  );
}

// ---------- PRIVACIDADE (provisória) ----------
export function Privacidade({ a }: { a: Acoes }) {
  return (
    <>
      <Titulo>Política de privacidade</Titulo>
      <div style={{ ...card, fontSize: 17, lineHeight: 1.6, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p style={{ margin: 0 }}>Texto provisório. A versão final será publicada antes do lançamento.</p>
        <p style={{ margin: 0 }}>Guardamos o seu nome, nacionalidade, e-mail e as respostas do treino para mostrar a sua evolução. Se você pedir ajuda, guardamos também o seu WhatsApp para um especialista falar com você. Você pode apagar o seu progresso a qualquer momento em Minha conta.</p>
        <p style={{ margin: 0 }}>Responsável pelos dados: [RESPONSÁVEL PELOS DADOS].</p>
      </div>
      <button onClick={() => a.ir('inicio')} className="btn btn-line" style={{ alignSelf: 'flex-start' }}>Voltar</button>
    </>
  );
}

// ---------- COMPARTILHAR ----------
export function Compartilhar({ score, onFechar }: { score: number; onFechar: () => void }) {
  const texto = `Acertei ${score} de 25 na prova de treino da nacionalidade espanhola! Treine grátis também: ${window.location.origin}`;
  return (
    <div className="modal-fundo" role="dialog" aria-modal="true" aria-label="Compartilhar resultado" onClick={onFechar}>
      <div style={{ width: '100%', maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 14 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ background: '#FEBE10', borderRadius: 24, padding: '30px 26px', display: 'flex', flexDirection: 'column', gap: 12, color: '#65103B' }}>
          <Logo h={32} size={19} color="#65103B" tile />
          <span className="gs" style={{ fontWeight: 700, fontSize: 32, lineHeight: 1.1 }}>Acertei {score} de 25 na prova de treino da nacionalidade!</span>
          <span style={{ fontSize: 16 }}>Treine grátis também: {window.location.host}</span>
        </div>
        <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer" onClick={onFechar}
          style={{ height: 58, borderRadius: 16, background: '#1F8A4C', color: '#FFFFFF', fontWeight: 700, fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>Abrir o WhatsApp</a>
        <button onClick={onFechar} className="btn" style={{ height: 50, background: '#FFFFFF', color: '#65103B', fontWeight: 600 }}>Agora não</button>
      </div>
    </div>
  );
}
