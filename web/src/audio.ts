// Áudio do enunciado das perguntas: arquivo gravado com a voz do ElevenLabs (Supabase Storage).
// Se o arquivo ainda não existir ou não tocar, cai na voz do próprio navegador (es-ES).
const BASE = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/audios`;
export const urlAudio = (id: number, pasta: 'perguntas' | 'amostras' = 'perguntas') => `${BASE}/${pasta}/${id}.mp3`;

let atual: HTMLAudioElement | null = null;

export function pararAudio() {
  if (atual) { try { atual.pause(); } catch { /* */ } atual = null; }
  try { window.speechSynthesis.cancel(); } catch { /* */ }
}

function vozDoNavegador(texto: string, semVoz: () => void) {
  try {
    const synth = window.speechSynthesis; synth.cancel();
    const u = new SpeechSynthesisUtterance(texto.replace(/…/g, '...')); u.lang = 'es-ES'; u.rate = 0.85; synth.speak(u);
  } catch { semVoz(); }
}

/** Toca o enunciado da pergunta (sempre em espanhol). */
export function ouvirPergunta(id: number, texto: string, semVoz: () => void) {
  pararAudio();
  const a = new Audio(urlAudio(id));
  atual = a;
  let caiu = false;
  const cair = () => { if (caiu || atual !== a) return; caiu = true; atual = null; vozDoNavegador(texto, semVoz); };
  a.addEventListener('error', cair);
  a.play().catch((e: unknown) => { if ((e as { name?: string })?.name !== 'AbortError') cair(); });
}
