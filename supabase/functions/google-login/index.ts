// Login com Google pelo botão do próprio site: o navegador recebe um "code" do Google (janela que
// mostra o domínio do site), e aqui trocamos esse code pelo id_token usando a senha do cliente.
// O site entra no Supabase com signInWithIdToken. Segredo: GOOGLE_CLIENT_SECRET.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let code = "";
  try { code = String((await req.json()).code ?? ""); } catch { return json({ error: "invalid" }, 400); }
  if (!code || code.length > 2000) return json({ error: "invalid" }, 400);

  // O ID do cliente é público (também está no site).
  const clientId = Deno.env.get("GOOGLE_CLIENT_ID") ?? "539221300734-isrcou8nltbcnde17ph2keatp952q52r.apps.googleusercontent.com";
  const secret = Deno.env.get("GOOGLE_CLIENT_SECRET");
  if (!clientId || !secret) return json({ error: "config" }, 500);

  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code, client_id: clientId, client_secret: secret,
      redirect_uri: "postmessage", grant_type: "authorization_code",
    }),
  });
  const t = await r.json().catch(() => ({}));
  if (!r.ok || !t.id_token) {
    console.error("google token", r.status, t.error);
    return json({ error: "google" }, 400);
  }
  return json({ id_token: t.id_token });
});
