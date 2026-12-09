// Cria a conta por e-mail e senha já confirmada (sem e-mail de confirmação).
// Provisório: quando o Postmark estiver ligado, voltamos ao cadastro normal com confirmação.
import { createClient } from "npm:@supabase/supabase-js@2";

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
  let body: { email?: string; password?: string };
  try { body = await req.json(); } catch { return json({ error: "invalid" }, 400); }
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) return json({ error: "email" }, 400);
  // Mesmas regras do Supabase Auth e da lista do site: 8+ caracteres, minúscula, maiúscula e número.
  if (password.length < 8 || password.length > 72 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    return json({ error: "password" }, 400);
  }

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    const msg = (error.message || "").toLowerCase();
    const code = (error as { code?: string }).code || "";
    if (code === "weak_password" || msg.includes("password")) return json({ error: "password" }, 400);
    if (code === "email_exists" || msg.includes("already") || msg.includes("exists") || (error as { status?: number }).status === 422) {
      return json({ error: "exists" }, 409);
    }
    console.error("createUser", error.message);
    return json({ error: "server" }, 500);
  }
  return json({ ok: true });
});
