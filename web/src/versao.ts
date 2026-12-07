// Quem deixa o site aberto numa aba continua com a versão antiga até recarregar.
// Aqui conferimos de tempos em tempos (e quando a aba volta a ficar visível) se saiu versão nova;
// se saiu, a próxima troca de tela recarrega a página sozinha, sem perder nada.
const atual = () => Array.from(document.querySelectorAll<HTMLScriptElement>('script[src*="/assets/"]')).map((s) => new URL(s.src).pathname).sort().join(',');

let novaVersao = false;
let ultimaChecagem = 0;

async function checar() {
  if (import.meta.env.DEV || Date.now() - ultimaChecagem < 60_000) return;
  ultimaChecagem = Date.now();
  try {
    const r = await fetch('/', { cache: 'no-store' });
    const html = await r.text();
    const scripts = Array.from(html.matchAll(/src="(\/assets\/[^"]+\.js)"/g)).map((m) => m[1]).sort().join(',');
    if (scripts && atual() && scripts !== atual()) novaVersao = true;
  } catch { /* sem internet: tenta depois */ }
}

export function vigiarVersao() {
  window.setInterval(checar, 5 * 60_000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checar(); });
}

/** Chamado a cada troca de tela: se já existe versão nova, recarrega em vez de trocar. */
export function recarregarSeNova(hashDestino: string) {
  if (!novaVersao) return false;
  window.location.hash = hashDestino;
  window.location.reload();
  return true;
}
