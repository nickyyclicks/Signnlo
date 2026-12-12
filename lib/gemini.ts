// Google Gemini, free tier only: no billing account, no Grounding with Google Search.
// Only public business facts and the agency's own public profile are sent, never private notes.
import { config } from "./config";
import { spacer } from "./limiter";
import { pacificDay } from "./time";

const g = globalThis as unknown as { __geminiDay?: { day: string; count: number } };

export class GeminiUnavailable extends Error {
  constructor(message: string, public reason: "no-key" | "daily" | "rate" | "error") { super(message); }
}

function bumpDaily() {
  const day = pacificDay();
  if (!g.__geminiDay || g.__geminiDay.day !== day) g.__geminiDay = { day, count: 0 };
  if (g.__geminiDay.count >= config.geminiDailyLimit) throw new GeminiUnavailable("The free Gemini quota for today is used up", "daily");
  g.__geminiDay.count++;
}

export function geminiWaitSeconds() {
  return Math.ceil(spacer("gemini", config.geminiRpm).waitTime() / 1000);
}

/**
 * One request, JSON out. `ownKey` is a Studio customer's own free key: their quota, not Signnlo's.
 */
export async function askGemini<T>(prompt: string, schema: object, opts: { ownKey?: string | null; signal?: AbortSignal; temperature?: number } = {}): Promise<T> {
  const key = opts.ownKey || config.geminiKey;
  if (!key) throw new GeminiUnavailable("No Gemini key is set", "no-key");
  if (!opts.ownKey) {
    bumpDaily();
    await spacer("gemini", config.geminiRpm).take(opts.signal);
  }
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiModel)}:generateContent`;
  const t = AbortSignal.timeout(45000);
  const res = await fetch(url, {
    method: "POST",
    signal: opts.signal ? AbortSignal.any([t, opts.signal]) : t,
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: opts.temperature ?? 0.3, responseMimeType: "application/json", responseSchema: schema },
    }),
  });
  if (res.status === 429) throw new GeminiUnavailable("Gemini is busy or today's free quota is used up", "rate");
  if (!res.ok) throw new GeminiUnavailable(`Gemini answered ${res.status}`, "error");
  const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  try { return JSON.parse(text) as T; } catch { throw new GeminiUnavailable("Gemini sent an answer that could not be read", "error"); }
}
