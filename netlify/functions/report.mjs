// Admin-only proxy to the Anthropic API for the "Generate team report" button.
// Env vars (Netlify > Site configuration > Environment variables):
//   ANTHROPIC_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY
export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const { SUPABASE_URL, SUPABASE_ANON_KEY, ANTHROPIC_API_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !ANTHROPIC_API_KEY) {
    return new Response("Server is not configured", { status: 500 });
  }

  // Only signed-in admins may call this (checked by Supabase with the caller's own token).
  const auth = req.headers.get("authorization") || "";
  const chk = await fetch(`${SUPABASE_URL}/rest/v1/rpc/is_admin`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: auth, "Content-Type": "application/json" },
    body: "{}",
  });
  if (!chk.ok || (await chk.json()) !== true) return new Response("Forbidden", { status: 403 });

  let prompt;
  try { ({ prompt } = await req.json()); } catch { return new Response("Bad request", { status: 400 }); }
  if (typeof prompt !== "string" || !prompt || prompt.length > 200000) return new Response("Bad request", { status: 400 });

  const up = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-5-5",
      max_tokens: 4000,
      stream: true,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!up.ok || !up.body) return new Response("Upstream error", { status: 502 });

  // Convert Anthropic's event stream into a plain text stream of the reply.
  const dec = new TextDecoder(), enc = new TextEncoder();
  let buf = "";
  const toText = new TransformStream({
    transform(chunk, ctl) {
      buf += dec.decode(chunk, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop();
      for (const l of lines) {
        if (!l.startsWith("data:")) continue;
        try {
          const j = JSON.parse(l.slice(5));
          if (j.type === "content_block_delta" && j.delta?.text) ctl.enqueue(enc.encode(j.delta.text));
        } catch {}
      }
    },
  });
  return new Response(up.body.pipeThrough(toText), {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
};
