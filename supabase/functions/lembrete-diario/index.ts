// Lembrete diário dos apps. O pg_cron chama uma vez por dia (header x-cron com a senha do Vault).
// Pega quem ainda não bateu a meta (função alvos_lembrete) e manda a PERGUNTA DO DIA: Android pelo Firebase Cloud Messaging
// (API v1) e iPhone direto pela Apple (APNs, ver ../_shared/apns.ts).
// A pergunta do dia segue a mesma regra do site e do app (datas especiais em dia.json, senão rodízio pelas 300).
// dia.json é gerado por web/scripts/exportar-dia.mjs (um teste do site avisa se ficar diferente).
// Segredo: FCM_CONTA_SERVICO = o JSON inteiro da chave da conta de serviço do Firebase.
// Teste sem enviar nada: POST com {"simular": true} (mesmo header) devolve as mensagens que sairiam.
import { createClient } from "npm:@supabase/supabase-js@2";
import dia from "./dia.json" with { type: "json" };
import { apnsConfigurado, enviarApns, tokenApns } from "../_shared/apns.ts";

type Alvo = { token: string; plataforma: string; idioma: string; nome: string; meta: number; feitas_hoje: number; dias_seguidos: number };
type Lang = "pt" | "es" | "en";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

// ---------- Pergunta do dia ----------
type Especial = { id: number; pt: string; es: string; en: string };
const PERGUNTAS = dia.perguntas as [number, string][];
const DATAS = dia.datas as Record<string, Especial>;

export function hojeMadrid(agora = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(agora);
}

export function perguntaDoDia(hoje = hojeMadrid()): { id: number; texto: string; motivo?: Especial } {
  const e = DATAS[hoje.slice(5, 10)];
  const q = e && PERGUNTAS.find((p) => p[0] === e.id);
  if (e && q) return { id: q[0], texto: q[1], motivo: e };
  const n = Math.floor(Date.parse(hoje) / 86400000);
  const r = PERGUNTAS[n % PERGUNTAS.length];
  return { id: r[0], texto: r[1] };
}

// ---------- Textos ----------
// Título: "Pergunta do dia" (ou o motivo da data especial). Texto: a pergunta, sempre em espanhol.
export function mensagem(a: Alvo, hoje = hojeMadrid()): { title: string; body: string } {
  const l: Lang = (["pt", "es", "en"].includes(a.idioma) ? a.idioma : "es") as Lang;
  const d = perguntaDoDia(hoje);
  const titulo = d.motivo
    ? `🗓️ ${d.motivo[l]}`
    : { pt: "⭐ Pergunta do dia", es: "⭐ Pregunta del día", en: "⭐ Question of the day" }[l];
  return { title: titulo, body: d.texto };
}

// ---------- Token do Google (conta de serviço, JWT RS256) ----------
const b64url = (b: ArrayBuffer | Uint8Array | string) => {
  const bytes = typeof b === "string" ? new TextEncoder().encode(b) : new Uint8Array(b as ArrayBuffer);
  let s = "";
  for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

async function tokenGoogle(conta: { client_email: string; private_key: string; token_uri?: string }): Promise<string> {
  const agora = Math.floor(Date.now() / 1000);
  const cab = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const corpo = b64url(JSON.stringify({
    iss: conta.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: conta.token_uri ?? "https://oauth2.googleapis.com/token",
    iat: agora, exp: agora + 3600,
  }));
  const pem = conta.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const chave = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const ass = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", chave, new TextEncoder().encode(`${cab}.${corpo}`));
  const r = await fetch(conta.token_uri ?? "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${cab}.${corpo}.${b64url(ass)}` }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error("oauth");
  return j.access_token;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  const senha = req.headers.get("x-cron") ?? "";
  const { data: ok } = await admin.rpc("lembrete_cron_ok", { p: senha });
  if (!senha || ok !== true) return json({ error: "forbidden" }, 403);

  let simular = false;
  try { simular = (await req.json())?.simular === true; } catch { /* corpo vazio */ }

  const { data: alvos, error } = await admin.rpc("alvos_lembrete");
  if (error) return json({ error: "alvos" }, 500);
  const lista = (alvos ?? []) as Alvo[];
  const hoje = hojeMadrid();
  if (simular) return json({ total: lista.length, mensagens: lista.map((a) => ({ idioma: a.idioma, ...mensagem(a, hoje) })) });
  if (lista.length === 0) return json({ enviados: 0 });

  const android = lista.filter((a) => a.plataforma !== "ios");
  const iphone = apnsConfigurado() ? lista.filter((a) => a.plataforma === "ios") : [];

  let enviados = 0;
  const mortos: string[] = [];

  if (android.length) {
    const bruto = Deno.env.get("FCM_CONTA_SERVICO");
    if (!bruto) return json({ error: "config" }, 500);
    const conta = JSON.parse(bruto);
    const acesso = await tokenGoogle(conta);
    const url = `https://fcm.googleapis.com/v1/projects/${conta.project_id}/messages:send`;
    // Em lotes pequenos para não estourar o tempo da função
    for (let i = 0; i < android.length; i += 20) {
      await Promise.all(android.slice(i, i + 20).map(async (a) => {
        const m = mensagem(a, hoje);
        const r = await fetch(url, {
          method: "POST",
          headers: { Authorization: `Bearer ${acesso}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            message: {
              token: a.token,
              notification: m,
              data: { abrir: "dia" },
              android: { priority: "normal", notification: { channel_id: "lembretes", color: "#ED1C2A" } },
              apns: { payload: { aps: { sound: "default" } } },
            },
          }),
        });
        if (r.ok) { enviados++; return; }
        const t = await r.text();
        if (r.status === 404 || t.includes("UNREGISTERED")) mortos.push(a.token);
      }));
    }
  }

  if (iphone.length) {
    const jwt = await tokenApns();
    for (let i = 0; i < iphone.length; i += 20) {
      await Promise.all(iphone.slice(i, i + 20).map(async (a) => {
        const r = await enviarApns(jwt, a.token, mensagem(a, hoje), "dia");
        if (r === "ok") enviados++;
        else if (r === "morto") mortos.push(a.token);
      }));
    }
  }
  if (mortos.length) await admin.rpc("apagar_push", { p_tokens: mortos });
  return json({ enviados, removidos: mortos.length, total: lista.length });
});
