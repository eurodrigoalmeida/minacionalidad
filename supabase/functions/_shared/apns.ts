// Envio direto para iPhone pela Apple (APNs), sem Firebase. Usado pelo lembrete-diario e pelo enviar-notificacao
// para os aparelhos com plataforma "ios" (o app do iPhone manda o token do APNs para registrar_push).
// Segredos (só existem depois da conta Apple Developer):
//   APNS_KEY_P8   = o conteúdo do arquivo .p8 da chave (Certificates, IDs & Profiles > Keys, com "Apple Push Notifications service")
//   APNS_KEY_ID   = o Key ID dessa chave (10 caracteres)
//   APNS_TEAM_ID  = o Team ID da conta (10 caracteres)
//   APNS_AMBIENTE = "sandbox" para builds do Xcode/Simulador; sem valor = produção (TestFlight e App Store)
// Sem os segredos, apnsConfigurado() = false e os aparelhos iPhone são só pulados.

export const APNS_TOPICO = "es.minacionalidad.app";

export function apnsConfigurado(): boolean {
  return !!(Deno.env.get("APNS_KEY_P8") && Deno.env.get("APNS_KEY_ID") && Deno.env.get("APNS_TEAM_ID"));
}

const b64url = (b: ArrayBuffer | Uint8Array | string) => {
  const bytes = typeof b === "string" ? new TextEncoder().encode(b) : new Uint8Array(b as ArrayBuffer);
  let s = "";
  for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

/** Token JWT (ES256) que a Apple pede em cada envio; vale até 1 hora. */
export async function tokenApns(): Promise<string> {
  const pem = (Deno.env.get("APNS_KEY_P8") ?? "").replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const chave = await crypto.subtle.importKey("pkcs8", der, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const cab = b64url(JSON.stringify({ alg: "ES256", kid: Deno.env.get("APNS_KEY_ID") }));
  const corpo = b64url(JSON.stringify({ iss: Deno.env.get("APNS_TEAM_ID"), iat: Math.floor(Date.now() / 1000) }));
  // O WebCrypto já devolve a assinatura no formato r||s que o JWT usa
  const ass = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, chave, new TextEncoder().encode(`${cab}.${corpo}`));
  return `${cab}.${corpo}.${b64url(ass)}`;
}

/**
 * Manda um aviso para um iPhone. Devolve "ok", "morto" (token que não existe mais: apagar) ou "erro".
 * abrir = "dia" faz o app abrir direto na pergunta do dia ao tocar.
 */
export async function enviarApns(jwt: string, token: string, m: { title: string; body: string }, abrir?: string): Promise<"ok" | "morto" | "erro"> {
  const host = Deno.env.get("APNS_AMBIENTE") === "sandbox" ? "api.sandbox.push.apple.com" : "api.push.apple.com";
  try {
    const r = await fetch(`https://${host}/3/device/${token}`, {
      method: "POST",
      headers: {
        authorization: `bearer ${jwt}`,
        "apns-topic": APNS_TOPICO,
        "apns-push-type": "alert",
        "apns-priority": "5",
        "content-type": "application/json",
      },
      body: JSON.stringify({ aps: { alert: m, sound: "default" }, ...(abrir ? { abrir } : {}) }),
    });
    if (r.ok) return "ok";
    // 410 = o app foi apagado do iPhone ou as notificações foram desligadas de vez
    if (r.status === 410) return "morto";
    const t = await r.text();
    if (t.includes("Unregistered")) return "morto";
    console.log("apns", r.status, t.slice(0, 200));
    return "erro";
  } catch (e) {
    console.log("apns", String(e).slice(0, 200));
    return "erro";
  }
}
