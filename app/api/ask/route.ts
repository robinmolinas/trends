/* Ask: write an answer to a brief from the atlas evidence only, with a free OpenRouter model.
   Any failure returns a code; the page then falls back to keyword search. */
import { buildPack, cleanAnswer, parseJson, promptFor } from "@/lib/ask";

export const runtime = "nodejs";
export const maxDuration = 60;

const FREE = [
  "openrouter/free",
  "nvidia/nemotron-3.5-super-vl:free",
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
  "z-ai/glm-5.3:free",
  "recursive/flint-v1.1:free",
];

const hits = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now(), win = hits.get(ip)?.filter((t) => now - t < 60_000) || [];
  win.push(now);
  hits.set(ip, win);
  if (hits.size > 5000) hits.clear();
  return win.length > 8;
}

const out = (body: object, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

class UpstreamError extends Error {
  status: number;
  detail: string;
  constructor(status: number, detail: string) {
    super(`upstream ${status}`);
    this.status = status;
    this.detail = detail;
  }
}

type CallResult = { text: string; resolvedModel: string; finishReason: string };

async function call(model: string, prompt: string, key: string, timeoutMs: number, structured = true): Promise<CallResult> {
  const payload: Record<string, unknown> = {
    model,
    messages: [{ role: "user", content: prompt }],
    temperature: 0.2,
    max_tokens: 3000,
  };
  if (structured) {
    payload.response_format = { type: "json_object" };
    payload.reasoning = { effort: "low", exclude: true };
  }

  const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
      "HTTP-Referer": process.env.SITE_URL || process.env.OPENROUTER_SITE_URL || "https://trends-lime.vercel.app",
      "X-Title": process.env.OPENROUTER_APP_NAME || "Trends Atlas",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!r.ok) {
    const detail = (await r.text().catch(() => "")).slice(0, 220);
    if (r.status === 400 && structured) {
      return call(model, prompt, key, timeoutMs, false);
    }
    throw new UpstreamError(r.status, detail);
  }

  const d = await r.json();
  const content = d?.choices?.[0]?.message?.content;
  const text = typeof content === "string"
    ? content
    : Array.isArray(content)
      ? content.map((p: { text?: unknown }) => (typeof p?.text === "string" ? p.text : "")).join("\n")
      : "";
  return {
    text,
    resolvedModel: String(d?.model || model),
    finishReason: String(d?.choices?.[0]?.finish_reason || ""),
  };
}

export async function POST(req: Request) {
  let body: { q?: unknown; ind?: unknown; craft?: unknown };
  try { body = await req.json(); } catch { return out({ ok: false, code: "bad_request" }, 400); }
  const q = typeof body.q === "string" ? body.q.trim() : "";
  if (q.length < 3) return out({ ok: false, code: "bad_request" }, 400);
  if (q.length > 6000) return out({ ok: false, code: "too_long" }, 413);
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local";
  if (limited(ip)) return out({ ok: false, code: "rate_limited" }, 429);

  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key) return out({ ok: false, code: "off" });

  const pack = buildPack(q, typeof body.ind === "string" ? body.ind : "", typeof body.craft === "string" ? body.craft : "");
  const prompt = promptFor(q, pack);
  const envModel = process.env.ASK_MODEL || process.env.KNOWLEDGE_GRAPH_LLM_MODEL || "";
  const want = envModel && FREE.includes(envModel) ? envModel : FREE[0];
  const queue = [want, ...FREE.filter((m) => m !== want)];
  const deadline = Date.now() + 52_000;

  for (const model of queue) {
    const remaining = deadline - Date.now();
    if (remaining < 5_000) break;
    try {
      const res = await call(model, prompt, key, Math.min(22_000, remaining));
      const parsed = parseJson(res.text);
      const answer = cleanAnswer(parsed, pack);
      if (answer) return out({ ok: true, answer, ev: pack.ev, model: res.resolvedModel });
      console.error("[ask] invalid json response", {
        model,
        resolvedModel: res.resolvedModel,
        finishReason: res.finishReason,
        len: res.text.length,
        parsedKeys: parsed && typeof parsed === "object" ? Object.keys(parsed as object) : null,
        preview: res.text.slice(0, 260),
      });
    } catch (e) {
      if (e instanceof UpstreamError) {
        console.error("[ask] openrouter error", { model, status: e.status, detail: e.detail });
        if (e.status === 401 || e.status === 403) break;
      } else {
        console.error("[ask] request failed", { model, error: e instanceof Error ? e.message : String(e) });
      }
    }
  }
  return out({ ok: false, code: "upstream" });
}
