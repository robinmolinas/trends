/* Ask: write an answer to a brief from the atlas evidence only, with a free OpenRouter model.
   Any failure returns a code; the page then falls back to keyword search. */
import { buildPack, cleanAnswer, parseJson, promptFor } from "@/lib/ask";

export const runtime = "nodejs";
export const maxDuration = 60;

const FREE = ["google/gemma-4-31b-it:free", "openai/gpt-oss-120b:free"];
const hits = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now(), win = hits.get(ip)?.filter((t) => now - t < 60_000) || [];
  win.push(now);
  hits.set(ip, win);
  if (hits.size > 5000) hits.clear();
  return win.length > 8;
}

const out = (body: object, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

async function call(model: string, prompt: string, key: string) {
  const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
      "HTTP-Referer": process.env.SITE_URL || "https://trends-lime.vercel.app",
      "X-Title": "Trends Atlas",
    },
    body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], temperature: 0.2, max_tokens: 1400, response_format: { type: "json_object" } }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!r.ok) throw new Error(`upstream ${r.status}`);
  const d = await r.json();
  return String(d?.choices?.[0]?.message?.content || "");
}

export async function POST(req: Request) {
  let body: { q?: unknown; ind?: unknown; craft?: unknown };
  try { body = await req.json(); } catch { return out({ ok: false, code: "bad_request" }, 400); }
  const q = typeof body.q === "string" ? body.q.trim() : "";
  if (q.length < 3) return out({ ok: false, code: "bad_request" }, 400);
  if (q.length > 6000) return out({ ok: false, code: "too_long" }, 413);
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local";
  if (limited(ip)) return out({ ok: false, code: "rate_limited" }, 429);

  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return out({ ok: false, code: "off" });

  const pack = buildPack(q, typeof body.ind === "string" ? body.ind : "", typeof body.craft === "string" ? body.craft : "");
  const prompt = promptFor(q, pack);
  const want = process.env.ASK_MODEL && FREE.includes(process.env.ASK_MODEL) ? process.env.ASK_MODEL : FREE[0];
  for (const model of [want, ...FREE.filter((m) => m !== want)]) {
    try {
      const answer = cleanAnswer(parseJson(await call(model, prompt, key)), pack);
      if (answer) return out({ ok: true, answer, ev: pack.ev, model });
    } catch { /* try the next free model */ }
  }
  return out({ ok: false, code: "upstream" });
}
