// Lembrete diário dos apps. O pg_cron chama uma vez por dia (header x-cron com a senha do Vault).
// Pega quem ainda não bateu a meta (função alvos_lembrete) e manda pelo Firebase Cloud Messaging (API v1).
// Segredo: FCM_CONTA_SERVICO = o JSON inteiro da chave da conta de serviço do Firebase.
// Teste sem enviar nada: POST com {"simular": true} (mesmo header) devolve as mensagens que sairiam.
import { createClient } from "npm:@supabase/supabase-js@2";

type Alvo = { token: string; plataforma: string; idioma: string; nome: string; meta: number; feitas_hoje: number; dias_seguidos: number };
type Lang = "pt" | "es" | "en";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

// ---------- Textos ----------
// Sem nada hoje e com sequência: proteger a sequência. Sem nada hoje: meta do dia. Começou: quanto falta.
export function mensagem(a: Alvo): { title: string; body: string } {
  const l: Lang = (["pt", "es", "en"].includes(a.idioma) ? a.idioma : "es") as Lang;
  const nome = (a.nome || "").trim().split(/\s+/)[0] ?? "";
  const ola = nome ? `¡Hola, ${nome}!` : "¡Hola!";
  const falta = Math.max(1, a.meta - a.feitas_hoje);
  if (a.feitas_hoje === 0 && a.dias_seguidos >= 2) {
    const n = a.dias_seguidos;
    return {
      pt: { title: `🔥 ${n} dias seguidos`, body: `${ola} Não perca sua sequência: responda algumas perguntas hoje.` },
      es: { title: `🔥 ${n} días seguidos`, body: `${ola} No pierdas tu racha: responde unas preguntas hoy.` },
      en: { title: `🔥 ${n} days in a row`, body: `${ola} Keep your streak going: answer a few questions today.` },
    }[l];
  }
  if (a.feitas_hoje === 0) {
    return {
      pt: { title: `${ola}`, body: `Sua meta de hoje: ${a.meta} perguntas. Leva poucos minutos.` },
      es: { title: `${ola}`, body: `Tu meta de hoy: ${a.meta} preguntas. Son pocos minutos.` },
      en: { title: `${ola}`, body: `Today's goal: ${a.meta} questions. It only takes a few minutes.` },
    }[l];
  }
  return {
    pt: { title: `Falta${falta === 1 ? "" : "m"} ${falta} pergunta${falta === 1 ? "" : "s"}`, body: `Você já fez ${a.feitas_hoje} de ${a.meta} hoje. Termine a meta do dia!` },
    es: { title: `Te falta${falta === 1 ? "" : "n"} ${falta} pregunta${falta === 1 ? "" : "s"}`, body: `Ya hiciste ${a.feitas_hoje} de ${a.meta} hoy. ¡Termina la meta del día!` },
    en: { title: `${falta} question${falta === 1 ? "" : "s"} to go`, body: `You've done ${a.feitas_hoje} of ${a.meta} today. Finish your daily goal!` },
  }[l];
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
  if (simular) return json({ total: lista.length, mensagens: lista.map((a) => ({ idioma: a.idioma, ...mensagem(a) })) });
  if (lista.length === 0) return json({ enviados: 0 });

  const bruto = Deno.env.get("FCM_CONTA_SERVICO");
  if (!bruto) return json({ error: "config" }, 500);
  const conta = JSON.parse(bruto);
  const acesso = await tokenGoogle(conta);
  const url = `https://fcm.googleapis.com/v1/projects/${conta.project_id}/messages:send`;

  let enviados = 0;
  const mortos: string[] = [];
  // Em lotes pequenos para não estourar o tempo da função
  for (let i = 0; i < lista.length; i += 20) {
    await Promise.all(lista.slice(i, i + 20).map(async (a) => {
      const m = mensagem(a);
      const r = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${acesso}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          message: {
            token: a.token,
            notification: m,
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
  if (mortos.length) await admin.rpc("apagar_push", { p_tokens: mortos });
  return json({ enviados, removidos: mortos.length, total: lista.length });
});
