// Notificação escrita no painel. Só administradores (is_admin).
// Ações: "contar" (celulares por público) e "enviar" (teste = só os celulares de quem está enviando).
// Cada celular recebe no idioma da pessoa (pt/es/en); se faltar o texto naquele idioma, vai em espanhol.
// Segredo: FCM_CONTA_SERVICO (o mesmo do lembrete-diario).
import { createClient } from "npm:@supabase/supabase-js@2";
import { apnsConfigurado, enviarApns, tokenApns } from "../_shared/apns.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

type Lang = "pt" | "es" | "en";
type Textos = Record<Lang, { titulo?: string; texto?: string }>;
type Alvo = { token: string; idioma: string; plataforma?: string };
const PUBLICOS = ["todos", "nao_estudou_hoje", "teste"];

const b64url = (b: ArrayBuffer | Uint8Array | string) => {
  const bytes = typeof b === "string" ? new TextEncoder().encode(b) : new Uint8Array(b as ArrayBuffer);
  let s = "";
  for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
async function tokenGoogle(conta: { client_email: string; private_key: string; token_uri?: string }): Promise<string> {
  const agora = Math.floor(Date.now() / 1000);
  const aud = conta.token_uri ?? "https://oauth2.googleapis.com/token";
  const cab = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const corpo = b64url(JSON.stringify({ iss: conta.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging", aud, iat: agora, exp: agora + 3600 }));
  const pem = conta.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const chave = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const ass = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", chave, new TextEncoder().encode(`${cab}.${corpo}`));
  const r = await fetch(aud, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${cab}.${corpo}.${b64url(ass)}` }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error("oauth");
  return j.access_token;
}

function textoPara(t: Textos, idioma: string): { title: string; body: string } | null {
  const ordem: Lang[] = [(["pt", "es", "en"].includes(idioma) ? idioma : "es") as Lang, "es", "pt", "en"];
  for (const l of ordem) {
    const x = t[l];
    if (x?.titulo?.trim() && x?.texto?.trim()) return { title: x.titulo.trim().slice(0, 80), body: x.texto.trim().slice(0, 400) };
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const url = Deno.env.get("SUPABASE_URL")!;
  const doUsuario = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false },
  });
  const { data: ehAdmin } = await doUsuario.rpc("is_admin");
  if (ehAdmin !== true) return json({ error: "acesso" }, 403);
  const { data: eu } = await doUsuario.auth.getUser();
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json({ error: "invalid" }, 400); }
  const acao = String(b.acao ?? "");
  const publico = PUBLICOS.includes(String(b.publico)) ? String(b.publico) : "todos";

  // Quem recebe
  let q = admin.from("push_tokens").select("token,idioma,user_id,plataforma");
  if (publico === "teste") q = q.eq("user_id", eu.user?.id ?? "");
  const { data: lista, error } = await q;
  if (error) return json({ error: "banco" }, 500);
  let alvos = (lista ?? []) as (Alvo & { user_id: string })[];
  if (publico === "nao_estudou_hoje" && alvos.length) {
    const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" });
    const hojeMadri = dia.format(new Date());
    const { data: recentes } = await admin.from("answers").select("user_id,created_at")
      .gte("created_at", new Date(Date.now() - 36 * 3600e3).toISOString())
      .in("user_id", [...new Set(alvos.map((a) => a.user_id))]);
    const hoje = (recentes ?? []).filter((r: { created_at: string }) => dia.format(new Date(r.created_at)) === hojeMadri);
    const estudou = new Set((hoje ?? []).map((r: { user_id: string }) => r.user_id));
    alvos = alvos.filter((a) => !estudou.has(a.user_id));
  }
  // Idioma atual do perfil vale mais que o guardado no celular
  if (alvos.length) {
    const { data: perfis } = await admin.from("profiles").select("id,idioma").in("id", [...new Set(alvos.map((a) => a.user_id))]);
    const idi = new Map((perfis ?? []).map((p: { id: string; idioma: string | null }) => [p.id, p.idioma]));
    alvos = alvos.map((a) => ({ ...a, idioma: idi.get(a.user_id) || a.idioma }));
  }

  if (acao === "contar") {
    const por: Record<string, number> = {};
    alvos.forEach((a) => { por[a.idioma] = (por[a.idioma] ?? 0) + 1; });
    return json({ total: alvos.length, pessoas: new Set(alvos.map((a) => a.user_id)).size, porIdioma: por });
  }
  if (acao !== "enviar") return json({ error: "acao" }, 400);

  const textos = (b.textos ?? {}) as Textos;
  if (!textoPara(textos, "es")) return json({ error: "sem_texto" }, 400);
  if (!alvos.length) return json({ enviados: 0, total: 0 });

  const android = alvos.filter((a) => a.plataforma !== "ios");
  const iphone = apnsConfigurado() ? alvos.filter((a) => a.plataforma === "ios") : [];

  let enviados = 0;
  const mortos: string[] = [];

  if (android.length) {
    const bruto = Deno.env.get("FCM_CONTA_SERVICO");
    if (!bruto) return json({ error: "sem_chave" }, 500);
    const conta = JSON.parse(bruto);
    const acesso = await tokenGoogle(conta);
    const fcm = `https://fcm.googleapis.com/v1/projects/${conta.project_id}/messages:send`;
    for (let i = 0; i < android.length; i += 20) {
      await Promise.all(android.slice(i, i + 20).map(async (a) => {
        const m = textoPara(textos, a.idioma);
        if (!m) return;
        const r = await fetch(fcm, {
          method: "POST",
          headers: { Authorization: `Bearer ${acesso}`, "Content-Type": "application/json" },
          body: JSON.stringify({ message: { token: a.token, notification: m,
            android: { priority: "high", notification: { channel_id: "lembretes", color: "#ED1C2A" } },
            apns: { payload: { aps: { sound: "default" } } } } }),
        });
        if (r.ok) { enviados++; return; }
        const t = await r.text();
        if (r.status === 404 || t.includes("UNREGISTERED")) mortos.push(a.token);
      }));
    }
  }

  // iPhone: direto pela Apple (só depois que os segredos APNS_* existirem)
  if (iphone.length) {
    const jwt = await tokenApns();
    for (let i = 0; i < iphone.length; i += 20) {
      await Promise.all(iphone.slice(i, i + 20).map(async (a) => {
        const m = textoPara(textos, a.idioma);
        if (!m) return;
        const r = await enviarApns(jwt, a.token, m);
        if (r === "ok") enviados++;
        else if (r === "morto") mortos.push(a.token);
      }));
    }
  }
  if (mortos.length) await admin.rpc("apagar_push", { p_tokens: mortos });
  await admin.from("push_envios").insert({ por: eu.user?.id ?? null, publico, textos, total: alvos.length, enviados });
  return json({ enviados, total: alvos.length, removidos: mortos.length });
});
