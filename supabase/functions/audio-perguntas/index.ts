// Gera o áudio do enunciado das perguntas com o ElevenLabs e guarda no Storage (bucket público "audios").
// Só administradores (is_admin) podem chamar. Segredo: ELEVENLABS_API_KEY (nunca vai para o site).
// Ações: "saldo" (créditos do plano), "listar" (arquivos já gerados) e "gerar" (até 5 perguntas por chamada).
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const BUCKET = "audios";
const PASTAS = ["amostras", "perguntas"];
const MODELOS = ["eleven_v3", "eleven_v4", "eleven_multilingual_v2", "eleven_flash_v2_5", "eleven_turbo_v2_5"];
const API = "https://api.elevenlabs.io/v1";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const auth = req.headers.get("Authorization") ?? "";
  const doUsuario = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } }, auth: { persistSession: false },
  });
  const { data: ehAdmin } = await doUsuario.rpc("is_admin");
  if (ehAdmin !== true) return json({ error: "acesso" }, 403);

  const chave = Deno.env.get("ELEVENLABS_API_KEY");
  if (!chave) return json({ error: "sem_chave" }, 500);
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json({ error: "invalid" }, 400); }
  const acao = String(b.acao ?? "");

  if (acao === "saldo") {
    const r = await fetch(`${API}/user/subscription`, { headers: { "xi-api-key": chave } });
    if (!r.ok) return json({ error: "elevenlabs", status: r.status, detalhe: (await r.text()).slice(0, 300) }, 502);
    const s = await r.json();
    return json({
      usados: s.character_count, limite: s.character_limit, plano: s.tier,
      renova: s.next_character_count_reset_unix ?? null,
    });
  }

  const pasta = String(b.pasta ?? "");
  if (!PASTAS.includes(pasta)) return json({ error: "pasta" }, 400);

  if (acao === "listar") {
    const { data, error } = await admin.storage.from(BUCKET).list(pasta, { limit: 1000 });
    if (error) return json({ error: "storage", detalhe: error.message }, 500);
    return json({ arquivos: (data || []).map((f) => ({ nome: f.name, em: f.updated_at })) });
  }

  if (acao === "gerar") {
    const voz = String(b.voz ?? Deno.env.get("ELEVENLABS_VOICE_ID") ?? "");
    const modelo = String(b.modelo ?? "eleven_v3");
    const prefixo = String(b.prefixo ?? "").slice(0, 120);
    const itens = Array.isArray(b.itens) ? b.itens.slice(0, 5) : [];
    if (!/^[A-Za-z0-9]{10,40}$/.test(voz)) return json({ error: "voz" }, 400);
    if (!MODELOS.includes(modelo)) return json({ error: "modelo" }, 400);

    const resultados = await Promise.all(itens.map(async (it: { id?: unknown; texto?: unknown }) => {
      const id = Number(it?.id); const texto = String(it?.texto ?? "").trim();
      if (!Number.isInteger(id) || id <= 0 || !texto || texto.length > 500) return { id, ok: false, erro: "item" };
      const corpo: Record<string, unknown> = {
        text: (prefixo ? prefixo + " " : "") + texto.replace(/…/g, "..."),
        model_id: modelo,
        language_code: "es",
      };
      const r = await fetch(`${API}/text-to-speech/${voz}?output_format=mp3_44100_128`, {
        method: "POST",
        headers: { "xi-api-key": chave, "Content-Type": "application/json", Accept: "audio/mpeg" },
        body: JSON.stringify(corpo),
      });
      if (!r.ok) return { id, ok: false, erro: `elevenlabs ${r.status}: ${(await r.text()).slice(0, 200)}` };
      const audio = new Uint8Array(await r.arrayBuffer());
      const { error } = await admin.storage.from(BUCKET).upload(`${pasta}/${id}.mp3`, audio, {
        contentType: "audio/mpeg", upsert: true, cacheControl: "300",
      });
      if (error) return { id, ok: false, erro: `storage: ${error.message}` };
      return { id, ok: true, caracteres: String(corpo.text).length };
    }));
    return json({ resultados });
  }

  return json({ error: "acao" }, 400);
});
