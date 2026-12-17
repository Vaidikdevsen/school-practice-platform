import { HttpError } from "../config/supabaseAdmin";

/*
 * Files people attach for the AI (a photo of a question paper, a scanned page, a PDF).
 * Only a few safe types are accepted, the real file type is checked from the first bytes (not just the name the browser
 * reports), and size is capped. The AI only ever READS these files. It has no way to change the database: anything it
 * drafts from a file goes back to a teacher to review first.
 */
export type AiAttachment = { mimeType: string; data: string };

export const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;
const ALLOWED = ["image/png", "image/jpeg", "image/webp", "application/pdf"] as const;

function sniff(bytes: Buffer): string | null {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 12 && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (bytes.length >= 5 && bytes.subarray(0, 5).toString("ascii") === "%PDF-") return "application/pdf";
  return null;
}

/** Returns a clean attachment, or throws a 400 with a plain message. `raw` is `{ mimeType, data }` with base64 `data`. */
export function validateAttachment(raw: unknown): AiAttachment {
  if (!raw || typeof raw !== "object") throw new HttpError(400, "Attach a photo or PDF.");
  const { mimeType, data } = raw as { mimeType?: unknown; data?: unknown };
  if (typeof data !== "string" || data.length === 0) throw new HttpError(400, "The attached file is empty.");
  // base64 is about 4/3 the size of the file; reject early before decoding something huge.
  if (data.length > Math.ceil((MAX_ATTACHMENT_BYTES * 4) / 3) + 8) {
    throw new HttpError(413, "That file is too big. Keep it under 4 MB.");
  }
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(data)) throw new HttpError(400, "The attached file could not be read.");
  const bytes = Buffer.from(data, "base64");
  if (bytes.length === 0 || bytes.length > MAX_ATTACHMENT_BYTES) throw new HttpError(413, "That file is too big. Keep it under 4 MB.");
  const real = sniff(bytes);
  if (!real || !(ALLOWED as readonly string[]).includes(real)) {
    throw new HttpError(400, "Only PNG, JPG, WEBP photos and PDF files are allowed.");
  }
  if (typeof mimeType === "string" && mimeType && mimeType !== real && !(mimeType === "image/jpg" && real === "image/jpeg")) {
    throw new HttpError(400, "The file type does not match its contents.");
  }
  return { mimeType: real, data };
}

export const geminiInlinePart = (a: AiAttachment) => ({ inlineData: { mimeType: a.mimeType, data: a.data } });

const MODELS = ["gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.8-flash", "gemini-flash-latest"];

export const aiConfigured = () => (process.env.GEMINI_API_KEY || process.env.AI_API_KEY || "").trim().length >= 20;

/** Asks Gemini for JSON about the attached files. Returns the parsed JSON, or null if the AI could not answer. */
export async function askGeminiJson(system: string, text: string, files: AiAttachment[]): Promise<unknown | null> {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.AI_API_KEY || "").trim();
  if (apiKey.length < 20) return null;
  const preferred = (process.env.GEMINI_MODEL || process.env.PRIMARY_GEMINI_MODEL || MODELS[0]).trim();
  const models = [preferred, ...MODELS].filter((m, i, a) => m && a.indexOf(m) === i);
  const deadline = Date.now() + 50_000;
  for (const model of models) {
    if (Date.now() > deadline) break;
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: "user", parts: [{ text }, ...files.map(geminiInlinePart)] }],
            generationConfig: { temperature: 0.2, maxOutputTokens: 8000, responseMimeType: "application/json" },
          }),
          signal: AbortSignal.timeout(Math.max(5_000, Math.min(25_000, deadline - Date.now()))),
        }
      );
      if (!res.ok) continue;
      const data: any = await res.json();
      const raw: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      if (!raw) continue;
      try {
        return JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, ""));
      } catch {
        continue;
      }
    } catch {
      /* try the next model */
    }
  }
  return null;
}
