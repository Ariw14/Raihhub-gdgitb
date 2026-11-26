import { setTimeout as sleep } from "node:timers/promises";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

const TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS) || 60000;
export const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { timeout: TIMEOUT_MS },
});

export const MODELS = (process.env.GEMINI_MODELS || "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3.8-flash")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const RETRYABLE = new Set([429, 500, 502, 503, 504]);
const MODEL_UNAVAILABLE = new Set([404]);
const COOLDOWN_MS = 10 * 60 * 1000;
const UNAVAILABLE_COOLDOWN_MS = 60 * 60 * 1000;
const cooldownUntil = new Map();

function candidates() {
  const now = Date.now();
  const ready = MODELS.filter((m) => (cooldownUntil.get(m) || 0) <= now);
  return ready.length ? ready : MODELS;
}

export let lastModelUsed = null;

export async function generateJson({ schema, contents, systemInstruction, attempts = 3, signal }) {
  if (MODELS.length === 0) {
    throw new Error("GEMINI_MODELS kosong; tidak ada model yang dikonfigurasi.");
  }
  const jsonSchema = z.toJSONSchema(schema);
  delete jsonSchema.$schema;

  let lastErr;
  let sawInvalidOutput = false;

  for (let round = 0; round < attempts; round++) {
    let anyModelReachable = false;
    for (const model of candidates()) {
      signal?.throwIfAborted();
      try {
        const res = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            abortSignal: signal,
            responseMimeType: "application/json",
            responseJsonSchema: jsonSchema,
            temperature: 0.1,
          },
        });
        lastModelUsed = model;
        anyModelReachable = true;
        if (!res.text) {
          sawInvalidOutput = true;
          continue;
        }
        const parsed = schema.safeParse(JSON.parse(res.text));
        if (parsed.success) return parsed.data;
        sawInvalidOutput = true;
        const summary = parsed.error.issues
          .slice(0, 3)
          .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
          .join("; ");
        console.warn(`[Gemini] Skema tidak valid (${model}): ${summary}`);
      } catch (e) {
        signal?.throwIfAborted();
        if (e instanceof SyntaxError) {
          anyModelReachable = true;
          sawInvalidOutput = true;
          console.warn(`[Gemini] JSON rusak (${model}): ${e.message}`);
          continue;
        }
        lastErr = e;
        if (MODEL_UNAVAILABLE.has(e.status)) {
          console.warn(`[Gemini] Model tidak tersedia (${model}, HTTP ${e.status}), beralih ke model berikutnya.`);
          cooldownUntil.set(model, Date.now() + UNAVAILABLE_COOLDOWN_MS);
          continue;
        }
        if (e.status && !RETRYABLE.has(e.status)) throw e;
        cooldownUntil.set(model, Date.now() + COOLDOWN_MS);
      }
    }
    if (sawInvalidOutput && anyModelReachable && !lastErr) return null;
    await sleep(2000 * 2 ** round, undefined, { signal });
  }
  if (sawInvalidOutput && !lastErr) return null;
  throw lastErr || new Error("Semua model Gemini gagal merespons.");
}

export const EMBED_MODEL = process.env.GEMINI_EMBED_MODEL || "gemini-embedding-001";

export async function embed(texts, kind = "document", signal) {
  const res = await ai.models.embedContent({
    model: EMBED_MODEL,
    contents: texts,
    config: {
      abortSignal: signal,
      outputDimensionality: 1024,
      taskType: kind === "query" ? "RETRIEVAL_QUERY" : "RETRIEVAL_DOCUMENT",
    },
  });
  return res.embeddings.map(({ values }) => {
    const n = Math.hypot(...values) || 1;
    return values.map((v) => v / n);
  });
}
