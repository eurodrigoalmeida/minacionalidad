// Guia do primeiro acesso: destaca cada parte da tela e explica em uma frase.
// Fica marcado no navegador como visto; pode ser aberto de novo em "Minha conta".
import { useCallback, useEffect, useLayoutEffect, useState, type CSSProperties } from 'react';
import type { Lang } from './textos';

export const CHAVE_GUIA = 'minac.guia.v1';
export const guiaVisto = () => { try { return localStorage.getItem(CHAVE_GUIA) === '1'; } catch { return true; } };
const marcarVisto = () => { try { localStorage.setItem(CHAVE_GUIA, '1'); } catch { /* */ } };

type Passo = { alvo?: string; titulo: Record<Lang, string>; texto: Record<Lang, string> };

/** O menu "Mais" só fala do que aparece nele: por assunto e evolução podem estar desligados. */
function textoMais(assuntos: boolean, evolucao: boolean): Record<Lang, string> {
  if (assuntos && evolucao) return { pt: 'Aqui ficam os assuntos, sua evolução e sua conta.', en: 'Topics, your progress and your account live here.', es: 'Aquí están los temas, tu evolución y tu cuenta.' };
  if (assuntos) return { pt: 'Aqui ficam os assuntos e sua conta.', en: 'Topics and your account live here.', es: 'Aquí están los temas y tu cuenta.' };
  if (evolucao) return { pt: 'Aqui ficam sua evolução e sua conta.', en: 'Your progress and your account live here.', es: 'Aquí están tu evolución y tu cuenta.' };
  return { pt: 'Aqui fica a sua conta.', en: 'Your account lives here.', es: 'Aquí está tu cuenta.' };
}
const PASSOS: Passo[] = [
  { titulo: { pt: 'Bem-vindo à Mi Nacionalidad', en: 'Welcome to Mi Nacionalidad', es: 'Bienvenido a Mi Nacionalidad' },
    texto: { pt: 'Em menos de um minuto te mostro onde fica cada coisa. Você pode pular quando quiser.', en: 'In under a minute I will show you around. You can skip anytime.', es: 'En menos de un minuto te enseño dónde está cada cosa. Puedes saltarlo cuando quieras.' } },
  { alvo: 'nota', titulo: { pt: 'Sua nota', en: 'Your score', es: 'Tu nota' },
    texto: { pt: 'É a nota da sua última prova de treino. Para passar, são 15 de 25. Fez outra prova, a nota atualiza.', en: 'It is the score of your last practice test. You pass with 15 out of 25. Take another test to update it.', es: 'Es la nota de tu último examen de práctica. Se aprueba con 15 de 25. Haz otro examen para actualizarla.' } },
  { alvo: 'estudar', titulo: { pt: 'Estudar', en: 'Study', es: 'Estudiar' },
    texto: { pt: '10 perguntas por vez, escolhidas onde você mais precisa. É o melhor jeito de começar.', en: '10 questions at a time, picked where you need them most. The best place to start.', es: '10 preguntas cada vez, elegidas donde más lo necesitas. Lo mejor para empezar.' } },
  { alvo: 'prova', titulo: { pt: 'Prova de treino', en: 'Practice exam', es: 'Examen de práctica' },
    texto: { pt: '25 perguntas em 45 minutos, igualzinho à prova do Instituto Cervantes.', en: '25 questions in 45 minutes, just like the real exam.', es: '25 preguntas en 45 minutos, igual que el examen real.' } },
  { alvo: 'assuntos', titulo: { pt: 'Por assunto', en: 'By topic', es: 'Por tema' },
    texto: { pt: 'As 300 perguntas divididas nos 5 assuntos da prova. Treine o que estiver mais fraco.', en: 'All 300 questions split into the 5 exam topics. Train your weakest one.', es: 'Las 300 preguntas en los 5 temas del examen. Entrena el más flojo.' } },
  { alvo: 'erros', titulo: { pt: 'Meus erros', en: 'My mistakes', es: 'Mis errores' },
    texto: { pt: 'Toda pergunta que você errar vem para cá até você acertar.', en: 'Every question you miss lands here until you get it right.', es: 'Cada pregunta que falles llega aquí hasta que la aciertes.' } },
  { alvo: 'evolucao', titulo: { pt: 'Minha evolução', en: 'My progress', es: 'Mi evolución' },
    texto: { pt: 'Suas provas de treino e seu acerto em cada assunto ao longo do tempo.', en: 'Your practice exams and accuracy per topic over time.', es: 'Tus exámenes de práctica y tu acierto por tema con el tiempo.' } },
  // O texto do "Mais" é montado em textoMais(), conforme o que está ligado
  { alvo: 'mais', titulo: { pt: 'Mais', en: 'More', es: 'Más' },
    texto: { pt: '', en: '', es: '' } },
  { alvo: 'ajuda', titulo: { pt: 'Ajuda com a nacionalidade', en: 'Help with citizenship', es: 'Ayuda con la nacionalidad' },
    texto: { pt: 'A prova é só uma parte. Se quiser ajuda com o processo todo, é por aqui.', en: 'The exam is just one step. If you want help with the whole process, start here.', es: 'El examen es solo una parte. Si quieres ayuda con todo el proceso, es por aquí.' } },
  { titulo: { pt: 'Tudo pronto', en: 'All set', es: 'Todo listo' },
    texto: { pt: 'Comece pelo Estudar. Uns minutos por dia já fazem a nota subir.', en: 'Start with Study. A few minutes a day moves your score.', es: 'Empieza por Estudiar. Unos minutos al día ya suben la nota.' } },
];
const BOTOES: Record<Lang, { prox: string; volta: string; pula: string; fim: string; de: string }> = {
  pt: { prox: 'Próximo', volta: 'Voltar', pula: 'Pular guia', fim: 'Começar', de: 'de' },
  en: { prox: 'Next', volta: 'Back', pula: 'Skip', fim: 'Start', de: 'of' },
  es: { prox: 'Siguiente', volta: 'Atrás', pula: 'Saltar', fim: 'Empezar', de: 'de' },
};

/** Primeiro elemento visível com aquele data-tour (o menu tem versões para celular e computador). */
function achar(alvo?: string): HTMLElement | null {
  if (!alvo) return null;
  const els = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${alvo}"]`));
  return els.find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }) || null;
}

export function Guia({ lang, fechar, assuntos, evolucao }: { lang: Lang; fechar: () => void; assuntos: boolean; evolucao: boolean }) {
  // Só passos cujo alvo existe na tela (um recurso desligado some do guia)
  // Calculado depois que a tela está montada: durante a renderização os alvos ainda não existem
  const [passos, setPassos] = useState<Passo[]>(() => PASSOS.filter((p) => !p.alvo));
  const [i, setI] = useState(0);
  useLayoutEffect(() => {
    setPassos(PASSOS.filter((p) => !p.alvo || achar(p.alvo)).map((p) => (p.alvo === 'mais' ? { ...p, texto: textoMais(assuntos, evolucao) } : p)));
  }, [assuntos, evolucao]);
  const [ret, setRet] = useState<DOMRect | null>(null);
  const [tela, setTela] = useState({ w: window.innerWidth, h: window.innerHeight });
  const p = passos[Math.min(i, passos.length - 1)];
  const b = BOTOES[lang];
  const ultimo = i === passos.length - 1;

  const sair = useCallback(() => { marcarVisto(); fechar(); }, [fechar]);

  const medir = useCallback(() => {
    setTela({ w: window.innerWidth, h: window.innerHeight });
    const el = achar(p.alvo);
    setRet(el ? el.getBoundingClientRect() : null);
  }, [p]);

  useLayoutEffect(() => {
    const el = achar(p.alvo);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 70 || r.bottom > window.innerHeight - 220) el.scrollIntoView({ block: 'center' });
      if (r.left < 0 || r.right > window.innerWidth) el.scrollIntoView({ inline: 'center', block: 'nearest' });
    }
    medir();
  }, [p, medir]);

  useEffect(() => {
    window.addEventListener('resize', medir);
    window.addEventListener('scroll', medir, true);
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') sair();
      if (e.key === 'ArrowRight') setI((x) => Math.min(passos.length - 1, x + 1));
      if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1));
    };
    window.addEventListener('keydown', tecla);
    return () => { window.removeEventListener('resize', medir); window.removeEventListener('scroll', medir, true); window.removeEventListener('keydown', tecla); };
  }, [medir, sair, passos.length]);

  const folga = 8;
  const largura = Math.min(360, tela.w - 32);
  let estiloCartao: CSSProperties;
  if (ret) {
    const abaixo = tela.h - ret.bottom > 230 || ret.top < 230;
    const left = Math.max(16, Math.min(tela.w - largura - 16, ret.left + ret.width / 2 - largura / 2));
    estiloCartao = abaixo
      ? { top: Math.min(tela.h - 200, ret.bottom + folga + 12), left }
      : { bottom: tela.h - ret.top + folga + 12, left };
    // Itens do menu lateral: cartão ao lado, não embaixo
    if (ret.right < tela.w * 0.35 && tela.w > 860) estiloCartao = { top: Math.max(16, Math.min(tela.h - 230, ret.top - 20)), left: ret.right + folga + 14 };
  } else {
    estiloCartao = { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="guia-titulo" style={{ position: 'fixed', inset: 0, zIndex: 80 }}>
      {ret ? (
        // Destaque sempre dentro da tela: no celular a barra de baixo encosta na borda e o contorno cortava
        <div aria-hidden style={{ position: 'fixed', top: Math.max(4, ret.top - folga), left: Math.max(4, ret.left - folga), width: Math.min(tela.w - 4, ret.right + folga) - Math.max(4, ret.left - folga), height: Math.min(tela.h - 4, ret.bottom + folga) - Math.max(4, ret.top - folga), borderRadius: 16, boxShadow: '0 0 0 9999px rgba(35,8,22,0.62)', outline: '3px solid #FEBE10', transition: 'all .25s ease', pointerEvents: 'none' }} />
      ) : <div aria-hidden style={{ position: 'fixed', inset: 0, background: 'rgba(35,8,22,0.62)' }} />}
      <div style={{ position: 'fixed', ...estiloCartao, width: largura, background: '#FFFFFF', borderRadius: 20, padding: 22, boxShadow: '0 18px 50px rgba(0,0,0,.25)', display: 'flex', flexDirection: 'column', gap: 10, color: '#65103B' }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: '#4A4344' }}>{i + 1} {b.de} {passos.length}</span>
        <h2 id="guia-titulo" className="gs" style={{ margin: 0, fontSize: 22 }}>{p.titulo[lang]}</h2>
        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5, color: '#2B2526' }}>{p.texto[lang]}</p>
        <div style={{ display: 'flex', gap: 4, margin: '4px 0' }} aria-hidden>
          {passos.map((_, k) => <span key={k} style={{ flex: 1, height: 4, borderRadius: 99, background: k <= i ? '#ED1C2A' : '#F0EFEF' }} />)}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
          {!ultimo && <button onClick={sair} style={{ border: 0, background: 'transparent', color: '#4A4344', fontSize: 15, fontWeight: 600, textDecoration: 'underline', padding: 0 }}>{b.pula}</button>}
          <span style={{ flex: 1 }} />
          {i > 0 && <button className="btn btn-line" onClick={() => setI(i - 1)} style={{ height: 44, fontSize: 15 }}>{b.volta}</button>}
          <button className="btn btn-red" autoFocus onClick={() => (ultimo ? sair() : setI(i + 1))} style={{ height: 44, fontSize: 15 }}>{ultimo ? b.fim : b.prox}</button>
        </div>
      </div>
    </div>
  );
}
