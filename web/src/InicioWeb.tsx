// Início no computador (web v3): saudação grande, nota em círculo, números do estudo,
// pergunta do dia respondida na própria tela, a semana em barras e os assuntos com ícones.
// No celular continua o Início da v6 (telas.tsx).
import { useState } from 'react';
import { ligado, useApp, useT } from './store';
import { TX } from './textos';
import { EXP, L, NOTA_PASSA, QS, calcular, hojeMadrid, notaDaProva, perguntaDoDia, type Resposta } from './logic';
import { ComNegrito, IconeAssunto } from './ui';
import { textoProva, TN, type Acoes } from './telas';

const diaDe = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date(iso));
const menosDias = (dia: string, n: number) => new Date(Date.parse(dia) - n * 86400000).toISOString().slice(0, 10);

/** Respostas por dia nos últimos 7 dias (o último é hoje) e quantos dias seguidos a pessoa estudou. */
function semanaEDias(log: Resposta[]) {
  const porDia: Record<string, number> = {};
  log.forEach((r) => { if (r.at) { const d = diaDe(r.at); porDia[d] = (porDia[d] || 0) + 1; } });
  const hoje = hojeMadrid();
  const semana = Array.from({ length: 7 }, (_, i) => { const d = menosDias(hoje, 6 - i); return { d, n: porDia[d] || 0 }; });
  let seguidos = 0;
  let k = porDia[hoje] ? 0 : 1; // quem ainda não estudou hoje não perde a sequência de ontem
  while (porDia[menosDias(hoje, k)]) { seguidos++; k++; }
  return { semana, seguidos };
}

const CHAVE_DIA = 'minac-dia';
function lerDia(): number | null {
  try { const v = JSON.parse(localStorage.getItem(CHAVE_DIA) || 'null'); return v && v.d === hojeMadrid() ? v.k : null; } catch { return null; }
}

export function InicioWeb({ a }: { a: Acoes }) {
  const { lang, perfil, log, history, flags, modo, registrarResposta } = useApp();
  const tx = TX[lang];
  const tn = TN[lang];
  const t_ = useT();
  const c = calcular(log);
  const comProva = ligado(flags, 'prova');
  const np = comProva ? notaDaProva(log, history) : null;
  const nota = comProva ? np?.nota ?? null : c.temNota ? c.nota : null;
  const vazio = nota == null;
  const apto = !vazio && nota >= NOTA_PASSA;
  const [mF, mL, mX] = comProva ? [tn.folga, tn.limite, tn.falta] : [tx.msgFolga, tx.msgLimite, tx.msgFalta];
  const msg = vazio ? '' : nota >= 20 ? mF : apto ? mL : mX.replace('{n}', String(NOTA_PASSA - nota));
  const quando = np ? (np.dias <= 0 ? tn.hoje : np.dias === 1 ? tn.ontem : tn.ha.replace('{n}', String(np.dias))) : '';
  const mostrarEstimativa = !!np && np.depois > 0 && c.temNota && c.nota !== np.nota;
  const primeiro = perfil.nome.trim().split(' ')[0];
  const pv = textoProva(perfil.dataProva, perfil.meta, lang);
  let hoje = '';
  try { hoje = new Intl.DateTimeFormat(lang === 'pt' ? 'pt-BR' : lang, { timeZone: 'Europe/Madrid', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()); hoje = hoje.charAt(0).toUpperCase() + hoje.slice(1); } catch { /* */ }

  const acertos = log.length ? Math.round((log.filter((r) => r.ok).length / log.length) * 100) : 0;
  const { semana, seguidos } = semanaEDias(log);
  const meta = perfil.meta || 20;
  const topo = Math.max(30, meta, ...semana.map((x) => x.n));
  const altura = (n: number) => Math.max(6, Math.round((n / topo) * 150));
  const fmtDia = new Intl.DateTimeFormat(lang === 'pt' ? 'pt-BR' : lang, { weekday: 'short', timeZone: 'UTC' });

  // Pergunta do dia, respondida aqui mesmo (fica marcada até amanhã)
  const dia = perguntaDoDia();
  const [resp, setResp] = useState<number | null>(lerDia);
  const respondeu = resp != null;
  const acertouDia = resp === dia[3];
  function responderDia(k: number) {
    if (respondeu) return;
    setResp(k);
    try { localStorage.setItem(CHAVE_DIA, JSON.stringify({ d: hojeMadrid(), k })); } catch { /* */ }
    registrarResposta(dia[0], k === dia[3], 'dia');
  }
  const expDia = EXP[lang][String(dia[0])];

  // Círculo da nota: 2πr com r = 80
  const volta = 502.65;
  const cheio = vazio ? 0 : (nota / 25) * volta;

  return (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 28, alignItems: 'stretch' }}>
        <div style={{ flex: '1.45 1 520px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 22, justifyContent: 'center', padding: '8px 0' }}>
          <span style={{ fontSize: 16, color: '#4A4344' }}>{hoje}</span>
          <h1 style={{ fontSize: 60, lineHeight: 1.02, letterSpacing: '-0.02em' }}>{primeiro ? `¡Hola, ${primeiro}!` : `¡Hola!`}</h1>
          <p style={{ margin: 0, fontSize: 20, lineHeight: 1.5, color: '#4A4344', maxWidth: 540 }}>
            <ComNegrito texto={t_('jaViuProva')} vars={{ a: c.vistas, b: QS.length }} /> <ComNegrito texto={t_('metaHoje')} vars={{ n: meta }} />
          </p>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            {ligado(flags, 'estudar') && (
              <button className="lift" onClick={a.estudar} style={{ flex: '1 1 240px', minHeight: 88, border: 0, borderRadius: 20, background: '#ED1C2A', color: '#FFFFFF', padding: '12px 18px', display: 'flex', alignItems: 'center', gap: 16, textAlign: 'left', boxShadow: '0 8px 22px rgba(237,28,42,0.28)' }}>
                <span style={{ width: 48, height: 48, flex: 'none', borderRadius: 14, background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 19V5" /></svg></span>
                <span><span style={{ display: 'block', fontSize: 20, fontWeight: 700, lineHeight: 1.2 }}>{tx.estudar}</span><span style={{ display: 'block', fontSize: 14, marginTop: 3 }}>{tx.estudarSub}</span></span>
              </button>
            )}
            {comProva && (
              <button className="lift" onClick={a.prova} style={{ flex: '1 1 240px', minHeight: 88, border: '2px solid #65103B', borderRadius: 20, background: '#FFFFFF', color: '#65103B', padding: '12px 18px', display: 'flex', alignItems: 'center', gap: 16, textAlign: 'left' }}>
                <span style={{ width: 48, height: 48, flex: 'none', borderRadius: 14, background: '#F2E3EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#65103B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M9 2h6" /></svg></span>
                <span><span style={{ display: 'block', fontSize: 20, fontWeight: 700, lineHeight: 1.2 }}>{t_('provaTreino')}</span><span style={{ display: 'block', fontSize: 14, marginTop: 3, color: '#4A4344' }}>{t_('provaSubCurto')}</span></span>
              </button>
            )}
          </div>
        </div>

        <div style={{ flex: '1 1 440px', minWidth: 0, background: '#65103B', color: '#FFFFFF', borderRadius: 28, padding: '30px 32px', display: 'flex', gap: 28, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ position: 'relative', width: 190, height: 190, flex: 'none' }}>
            <svg width="190" height="190" viewBox="0 0 190 190" aria-hidden="true" style={{ display: 'block', transform: 'rotate(-90deg)' }}>
              <circle cx="95" cy="95" r="80" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="18" />
              {!vazio && <circle cx="95" cy="95" r="80" fill="none" stroke="#FEBE10" strokeWidth="18" strokeLinecap="round" strokeDasharray={`${cheio.toFixed(1)} 999`} />}
            </svg>
            <span aria-hidden style={{ position: 'absolute', left: '50%', top: '50%', width: 4, height: 28, margin: '-14px 0 0 -2px', background: '#FFFFFF', borderRadius: 2, transform: `rotate(${(NOTA_PASSA / 25) * 360}deg) translateY(-80px)` }} />
            <span style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <span className="gs" data-tour="nota" style={{ fontSize: 64, fontWeight: 700, lineHeight: 1 }}>{vazio ? '–' : nota}</span>
              <span style={{ fontSize: 17, color: '#E7C9D8', marginTop: 2 }}>{tx.de25}</span>
            </span>
          </span>
          <span style={{ flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
            <span style={{ fontSize: 17, color: '#F2E3EB' }}>{comProva ? tn.titulo : tx.nota}</span>
            {!vazio && <span style={{ fontSize: 17, fontWeight: 800, letterSpacing: 0.5, padding: '7px 14px', borderRadius: 99, border: `2px solid ${apto ? '#FEBE10' : '#FFFFFF'}`, background: apto ? '#FEBE10' : 'transparent', color: apto ? '#65103B' : '#FFFFFF', whiteSpace: 'nowrap' }}>{apto ? t_('apto') : t_('naoApto')}</span>}
            <span style={{ fontSize: 20, fontWeight: 700, lineHeight: 1.35 }}>{vazio ? (comProva ? tn.semProva : t_('semNota')) : msg}</span>
            {mostrarEstimativa && <span style={{ fontSize: 15, color: '#F2E3EB', lineHeight: 1.45, background: 'rgba(255,255,255,0.1)', borderRadius: 12, padding: '10px 12px' }}>{tn.desde.replace('{n}', String(c.nota))}</span>}
            {np?.refazer && !mostrarEstimativa && <span style={{ fontSize: 15, color: '#F2E3EB' }}>{tn.velha}</span>}
            <span style={{ fontSize: 14, color: '#E7C9D8', lineHeight: 1.4 }}>{t_('marcaPassar')}{np && ` ${quando}.`}</span>
            <span style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
              {comProva && (vazio || np?.refazer) && <button onClick={a.prova} className="btn btn-yellow" style={{ height: 46, fontSize: 16 }}>{vazio ? tn.primeira : tn.nova}</button>}
              {ligado(flags, 'evolucao') && !vazio && <button onClick={() => a.ir('evolucao')} style={{ border: 0, background: 'transparent', color: '#FFFFFF', padding: 0, fontSize: 15, fontWeight: 700, textDecoration: 'underline' }}>{tx.verEvol}</button>}
            </span>
          </span>
        </div>
      </div>

      <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 18 }}>
        <Numero cor="#C4121F" fundo="#FDE3E5" d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" valor={c.vistas} resto={` / ${QS.length}`} rotulo={t_('stVistas')} />
        <Numero cor="#1F8A4C" fundo="#E3F3E9" d="m5 12 5 5L20 7" valor={`${acertos}%`} rotulo={t_('stAcertos')} />
        <Numero cor="#8a6400" fundo="#FFF1C7" d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z" valor={seguidos} rotulo={t_('stDias')} />
        {ligado(flags, 'erros') && <Numero cor="#65103B" fundo="#F2E3EB" d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v6M12 17h0" valor={c.errIds.length} rotulo={t_('stErros')} onClick={() => a.ir('erros')} />}
      </div>

      <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 24 }}>
        <section aria-label={t_('perguntaDia')} style={{ background: '#FFFFFF', borderRadius: 28, padding: 30, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <span style={{ fontSize: 14, fontWeight: 800, letterSpacing: 0.6, color: '#8a6400', background: '#FFF4D2', padding: '6px 12px', borderRadius: 99 }}>{tx.dia}</span>
          </div>
          <h2 lang="es" style={{ fontFamily: 'Inter, system-ui, sans-serif', fontSize: 26, lineHeight: 1.3, fontWeight: 700 }}>{dia[1]}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {dia[2].map((texto, k) => {
              let bg = '#FFFFFF', borda = '#E2E0E0', bBg = '#F0EFEF', bCor = '#65103B';
              if (respondeu && k === dia[3]) { bg = '#E3F3E9'; borda = '#1F8A4C'; bBg = '#1F8A4C'; bCor = '#FFFFFF'; }
              else if (respondeu && k === resp) { bg = '#FBE7E5'; borda = '#961B29'; bBg = '#961B29'; bCor = '#FFFFFF'; }
              return (
                <button key={k} onClick={() => responderDia(k)} disabled={respondeu} aria-pressed={k === resp}
                  style={{ textAlign: 'left', minHeight: 58, borderRadius: 16, padding: '10px 16px', display: 'flex', gap: 14, alignItems: 'center', fontSize: 18, lineHeight: 1.35, border: `2px solid ${borda}`, background: bg, color: '#65103B' }}>
                  <span style={{ width: 34, height: 34, flex: 'none', borderRadius: 99, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 15, background: bBg, color: bCor }}>{L[k]}</span>
                  <span lang="es">{texto}</span>
                </button>
              );
            })}
          </div>
          {respondeu && (
            <div role="status" style={{ borderRadius: 16, padding: '16px 18px', background: acertouDia ? '#E3F3E9' : '#FBE7E5', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 18, fontWeight: 800, color: acertouDia ? '#1F8A4C' : '#961B29' }}>{acertouDia ? t_('acertou') : `${t_('errou')}. ${t_('diaCerta', { l: L[dia[3]] })}`}</span>
              {expDia && <span style={{ fontSize: 16, lineHeight: 1.5, color: '#4A4344' }}>{expDia.p}</span>}
            </div>
          )}
          <span style={{ marginTop: 'auto', paddingTop: 6, display: 'flex', alignItems: 'center', gap: 10, fontSize: 15, color: '#4A4344' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4A4344" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>{t_('diaAqui')}
          </span>
        </section>

        <section aria-label={t_('semana')} style={{ background: '#FFFFFF', borderRadius: 28, padding: 30, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <span><span style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 24, fontWeight: 700 }}>{t_('semana')}</span><span style={{ display: 'block', fontSize: 15, color: '#4A4344', marginTop: 4 }}>{t_('semanaSub', { n: meta })}</span></span>
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 30, fontWeight: 700, color: '#ED1C2A' }}>{semana.reduce((x, y) => x + y.n, 0)}</span>
          </div>
          <div role="img" aria-label={t_('semanaAria', { v: semana.map((x) => x.n).join(', ') })} style={{ flex: 1, minHeight: 200, position: 'relative', display: 'flex', alignItems: 'flex-end', gap: 14, paddingTop: 10 }}>
            <span aria-hidden style={{ position: 'absolute', left: 0, right: 0, bottom: 25 + altura(meta), borderTop: '2px dashed #B5B1B1' }} />
            {semana.map((x, i) => {
              const ehHoje = i === 6;
              return (
                <span key={x.d} aria-hidden style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, position: 'relative' }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: '#4A4344' }}>{x.n}</span>
                  <span style={{ display: 'block', width: '100%', maxWidth: 44, height: altura(x.n), borderRadius: '10px 10px 4px 4px', background: x.n >= meta ? '#ED1C2A' : '#F6B8BD' }} />
                  <span style={{ fontSize: 14, fontWeight: ehHoje ? 800 : 600, color: ehHoje ? '#65103B' : '#4A4344', textTransform: 'capitalize' }}>{ehHoje ? t_('hojeCurto') : fmtDia.format(new Date(x.d + 'T12:00:00Z')).replace('.', '')}</span>
                </span>
              );
            })}
          </div>
          <button onClick={() => a.ir('conta')} style={{ textAlign: 'left', border: 0, background: '#FAF7F2', borderRadius: 16, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, color: '#65103B' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#65103B" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
            <span style={{ flex: 1 }}><span style={{ display: 'block', fontSize: 17, fontWeight: 700 }}>{pv.titulo}</span><span style={{ display: 'block', fontSize: 14, color: '#4A4344' }}>{pv.sub}</span></span>
          </button>
        </section>
      </div>

      {ligado(flags, 'assuntos') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
            <h2 style={{ fontSize: 30 }}>{tx.assunto}</h2>
            <button onClick={() => a.ir('assuntos')} style={{ border: 0, background: 'transparent', color: '#65103B', fontSize: 16, fontWeight: 700, textDecoration: 'underline' }}>{t_('verTodos')}</button>
          </div>
          <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
            {c.tarefas.map((t) => (
              <button key={t.n} className="lift" onClick={() => a.assunto(t.n)} style={{ textAlign: 'left', border: 0, background: '#FFFFFF', borderRadius: 22, padding: 20, display: 'flex', flexDirection: 'column', gap: 14, color: '#65103B' }}>
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  <IconeAssunto n={t.n} />
                  <span style={{ position: 'relative', width: 50, height: 50 }}>
                    <svg width="50" height="50" viewBox="0 0 50 50" aria-hidden="true" style={{ transform: 'rotate(-90deg)' }}><circle cx="25" cy="25" r="20" fill="none" stroke="#F0EFEF" strokeWidth="6" />{t.cov > 0 && <circle cx="25" cy="25" r="20" fill="none" stroke="#65103B" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${((t.cov / 100) * 125.66).toFixed(1)} 999`} />}</svg>
                    <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800 }}>{t.cov}%</span>
                  </span>
                </span>
                <span style={{ fontSize: 19, fontWeight: 700, lineHeight: 1.25 }}>{t.curto[lang]}</span>
                <span style={{ fontSize: 14, color: '#4A4344', lineHeight: 1.4, flex: 1 }}>{t.desc[lang]}</span>
                <span style={{ alignSelf: 'flex-start', fontSize: 13, fontWeight: 700, padding: '4px 10px', borderRadius: 99, background: t.tagBg, color: t.tagColor }}>{t_(t.tag)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {ligado(flags, 'ajuda') && (
        <div style={{ background: '#FFFFFF', borderRadius: 28, padding: '28px 32px', display: 'flex', alignItems: 'center', gap: 28, flexWrap: 'wrap' }}>
          <svg width="128" height="94" viewBox="8 22 104 76" aria-hidden="true" style={{ flex: 'none' }}><path d="M14 41H57C66.5 41 66.5 31 76 31H106V43H76C66.5 43 66.5 53 57 53H14Z" fill="#ED1C2A" /><path d="M14 53H57C66.5 53 66.5 43 76 43H106V67H76C66.5 67 66.5 77 57 77H14Z" fill="#FEBE10" /><path d="M14 77H57C66.5 77 66.5 67 76 67H106V79H76C66.5 79 66.5 89 57 89H14Z" fill="#ED1C2A" /></svg>
          <span style={{ flex: '1 1 360px' }}><span style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 26, fontWeight: 700, lineHeight: 1.2 }}>{tx.ajuda}</span><span style={{ display: 'block', fontSize: 17, color: '#4A4344', lineHeight: 1.5, marginTop: 6 }}>{tx.ajudaSub}</span></span>
          <button onClick={() => a.ir('ajuda')} className="btn btn-maroon" style={{ height: 56 }}>{t_('queroAjuda')}</button>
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

function Numero({ cor, fundo, d, valor, resto, rotulo, onClick }: { cor: string; fundo: string; d: string; valor: string | number; resto?: string; rotulo: string; onClick?: () => void }) {
  const miolo = (
    <>
      <span style={{ width: 52, height: 52, flex: 'none', borderRadius: 16, background: fundo, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg></span>
      <span style={{ minWidth: 0, flex: 1 }}>
        <span style={{ display: 'block', fontFamily: "'Space Grotesk', sans-serif", fontSize: 30, fontWeight: 700, lineHeight: 1.1 }}>{valor}{resto && <span style={{ fontSize: 17, color: '#4A4344', fontWeight: 500 }}>{resto}</span>}</span>
        <span style={{ display: 'block', fontSize: 15, color: '#4A4344', marginTop: 2 }}>{rotulo}</span>
      </span>
    </>
  );
  const estilo = { background: '#FFFFFF', borderRadius: 22, padding: 22, display: 'flex', gap: 16, alignItems: 'center', color: '#65103B' } as const;
  if (!onClick) return <div style={estilo}>{miolo}</div>;
  return (
    <button className="lift" onClick={onClick} style={{ ...estilo, border: 0, textAlign: 'left' }}>
      {miolo}
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#65103B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
    </button>
  );
}
