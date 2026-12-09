// Chamadas de ajuda com o processo de nacionalidade: no Início (computador) e no fim de prova ou estudo.
// O texto muda a cada dia para não cansar. Só aparecem com a chave "ajuda" ligada no painel.
import { ligado, useApp, useT } from './store';
import { hojeMadrid } from './logic';
import type { Chave } from './i18n';

const INICIO: [Chave, Chave, Chave][] = [['p1t', 'p1s', 'p1c'], ['p2t', 'p2s', 'p2c'], ['p3t', 'p3s', 'p3c'], ['p4t', 'p4s', 'p4c']];
const diaN = () => Math.floor(Date.parse(hojeMadrid()) / 86400000);

export function AjudaInicio({ abrir }: { abrir: () => void }) {
  const { flags } = useApp();
  const t = useT();
  if (!ligado(flags, 'ajuda')) return null;
  const [ti, su, cta] = INICIO[diaN() % INICIO.length];
  return (
    <button className="lift" onClick={abrir} style={{ border: 0, textAlign: 'left', background: '#FFF4D2', borderRadius: 20, padding: '16px 18px', display: 'flex', alignItems: 'center', gap: 14, color: '#65103B', flexWrap: 'wrap' }}>
      <span style={{ width: 46, height: 46, flex: 'none', borderRadius: 14, background: '#FEBE10', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#65103B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z" /><path d="M9 12l2 2 4-4" /></svg></span>
      <span style={{ flex: '1 1 220px', minWidth: 0 }}><span style={{ display: 'block', fontSize: 17, fontWeight: 800, lineHeight: 1.3 }}>{t(ti)}</span><span style={{ display: 'block', fontSize: 14, color: '#4A4344', lineHeight: 1.4, marginTop: 2 }}>{t(su)}</span></span>
      <span style={{ flex: 'none', fontSize: 15, fontWeight: 800, whiteSpace: 'nowrap' }}>{t(cta)} →</span>
    </button>
  );
}

export function AjudaResultado({ prova, abrir }: { prova: boolean; abrir: () => void }) {
  const { flags } = useApp();
  const t = useT();
  if (!ligado(flags, 'ajuda')) return null;
  const [ti, su, cta]: Chave[] = prova ? ['pProvaT', 'pProvaS', 'pProvaC'] : ['pEstT', 'pEstS', 'pEstC'];
  return (
    <div style={{ background: '#65103B', color: '#FFFFFF', borderRadius: 22, padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="gs" style={{ fontWeight: 700, fontSize: 22, lineHeight: 1.25 }}>{t(ti)}</div>
      <div style={{ fontSize: 16, color: '#F2E3EB', lineHeight: 1.5 }}>{t(su)}</div>
      <button className="lift" onClick={abrir} style={{ height: 54, border: 0, borderRadius: 14, background: '#FEBE10', color: '#65103B', fontWeight: 800, fontSize: 17 }}>{t(cta)}</button>
    </div>
  );
}
