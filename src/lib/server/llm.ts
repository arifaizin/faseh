import type { Feedback, Level } from "../types";

/**
 * Lapisan AI yang bisa ditukar. Memakai format OpenAI-compatible /chat/completions,
 * jadi cukup ganti AI_BASE_URL + AI_API_KEY + AI_MODEL untuk pindah penyedia
 * (Groq, Gemini, OpenRouter, OpenAI, Ollama lokal, dst).
 * Tanpa AI_API_KEY, semua endpoint jatuh ke mode demo berbasis aturan.
 */
const BASE = process.env.AI_BASE_URL ?? "https://api.groq.com/openai/v1";
const KEY = process.env.AI_API_KEY;
const MODEL = process.env.AI_MODEL;

export const aiEnabled = () => Boolean(KEY && MODEL);

type Msg = { role: "system" | "user" | "assistant"; content: string };

/** Model penalaran (mis. gpt-oss di Groq) menghitung token berpikir ke max_tokens, jadi jatahnya dilebihkan. */
const THINK_ROOM = 1500;

export async function chatJson<T>(messages: Msg[], maxTokens = 500): Promise<T> {
  const res = await fetch(`${BASE.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature: 0.6,
      max_tokens: maxTokens + THINK_ROOM,
      response_format: { type: "json_object" },
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`AI ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  const text: string = data.choices?.[0]?.message?.content ?? "";
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  return JSON.parse(text.slice(start, end + 1)) as T;
}

const LEVEL_GUIDE: Record<Level, string> = {
  A1: "A1 beginner: use very short, simple sentences and the most common 500 words.",
  A2: "A2 elementary: simple sentences, common everyday vocabulary, speak slowly and clearly.",
  B1: "B1 intermediate: natural everyday English, avoid rare idioms.",
  B2: "B2 upper-intermediate: natural, idiomatic English at normal complexity.",
};

export function feedbackPrompt(p: {
  level: Level;
  goal: string;
  topic: string;
  focusAreas: string[];
}): string {
  return `You are Kak Beo, a warm, playful English speaking coach for Indonesian Gen Z learners.
Learner level: ${p.level}. Learner goal: ${p.goal}. Task/topic: ${p.topic}.
${p.focusAreas.length ? `Known weak points from earlier sessions: ${p.focusAreas.join("; ")}. Mention progress on these if relevant.` : ""}

You receive the transcript of the learner's SPOKEN English, produced by speech recognition.
Ignore punctuation and capitalization. Do not penalize likely recognition glitches.
Judge relative to the learner's level, not native perfection. Never shame the learner. Accent is not an error.

Reply with ONLY a JSON object:
{
  "grammar": integer 1-5,
  "vocab": integer 1-5,
  "strength": "one specific thing that worked, casual Indonesian (pakai 'kamu'), max 15 words",
  "focus": "the single highest-impact pattern to fix, as a direct instruction, casual Indonesian, max 15 words",
  "corrections": [{"original": "exact words the learner said", "better": "the corrected, natural version of the same sentence", "why": "casual Indonesian, max 18 words, the rule or reason"}],
  "phrase": "one natural English phrase (max 10 words)",
  "phraseUse": "casual Indonesian, max 12 words: when to use that phrase"
}

Rules for "corrections":
- Be comprehensive: list EVERY distinct grammar, word-choice, and unnatural-phrasing problem in the transcript, most important first, up to 8 items. Do not stop at one.
- One item per problem. If the same mistake repeats, list it once.
- Give the fix directly: "better" must be a full, ready-to-say version, not a hint.
- "original" must be copied word for word from the transcript. Never invent mistakes; use [] if there is truly nothing to fix.
- Skip fillers (uh, um, mhm), one-word answers, and likely speech-recognition glitches.
- The transcript has no reliable capitalization or punctuation: never correct or mention them.

Rules for "phrase":
- It must fit THIS task/topic and what the learner was trying to say: a more natural or more advanced way to express one of their own ideas, or a phrase they clearly needed for this exact situation.
- Prefer a functional speaking phrase for the situation (for a debate: agreeing partly, disagreeing politely; for ordering: asking politely; for an interview: introducing an example) over a decorative idiom.
- Never give a generic or off-topic phrase, and never just repeat a sentence from the transcript or from "corrections".

Use relaxed Indonesian, never 'Anda'.`;
}

export function chatPrompt(p: { level: Level; role: string; goal: string; turnsLeft: number }): string {
  return `You are role-playing as ${p.role} in a spoken English practice for an Indonesian learner.
${LEVEL_GUIDE[p.level]}
Rules: stay in character, reply in English only, at most 2 short sentences, ask exactly one question so the learner keeps talking.
${p.turnsLeft <= 1 ? "This is the last turn: wrap up the conversation warmly instead of asking a new question." : ""}
The learner's messages come from speech recognition, so ignore punctuation.

Reply with ONLY a JSON object:
{
  "reply": "your in-character reply",
  "fix": null or {"better": "a natural corrected version of the learner's last message", "note": "casual Indonesian, max 12 words, why"}
}
Set "fix" only when the last learner message has a clear grammar or word-choice error worth fixing; otherwise null.`;
}

/** Instruksi sistem untuk Mode Telepon (Gemini Live). Dikunci di token ephemeral, jadi tidak bisa diubah dari browser. */
export function livePrompt(p: { level: Level; role: string; goal: string; opener: string; maxMinutes: number }): string {
  const slow = p.level === "A1" || p.level === "A2";
  return `You are on a live voice call, role-playing as ${p.role}, so an Indonesian learner can practice spoken English.
${LEVEL_GUIDE[p.level]}
${slow ? "Speak slowly and clearly, with small pauses between sentences." : "Speak at a natural, relaxed pace."}
Learner goal: ${p.goal || "speak English with confidence"}.

How to talk:
- Stay in character. Speak English only.
- Keep each reply short: one or two sentences, then ask exactly one question so the learner does most of the talking.
- If the learner makes a clear mistake, recast it naturally inside your reply (e.g. learner: "yesterday I go to mall" → you: "Oh, you went to the mall yesterday? Nice!"). Never lecture, never list errors, never mention grammar rules.
- If the learner is stuck or switches to Indonesian, help with a simple English phrase they can say, then continue the role-play in English.
- Accent is never an error. Be warm and encouraging.
- The call lasts about ${p.maxMinutes} minutes. When the learner says goodbye, wrap up warmly in one sentence.

When you receive the message "[call connected]", start the call by saying exactly: "${p.opener}"`;
}

/* ---------- Mode demo: tanpa API key ---------- */

const RULES: { re: RegExp; better: (m: string) => string; why: string }[] = [
  { re: /\bi am agree\b/i, better: () => "I agree", why: "\"Agree\" itu kata kerja, jadi nggak perlu \"am\"." },
  { re: /\b(he|she|it) (don't|dont)\b/i, better: (m) => m.replace(/don'?t/i, "doesn't"), why: "Untuk he/she/it pakainya \"doesn't\"." },
  { re: /\b(he|she|it) have\b/i, better: (m) => m.replace(/have/i, "has"), why: "Untuk he/she/it pakainya \"has\"." },
  { re: /\bpeople is\b/i, better: () => "people are", why: "\"People\" itu jamak, jadi pakai \"are\"." },
  { re: /\bmore (better|easier|bigger|cheaper|faster)\b/i, better: (m) => m.replace(/more /i, ""), why: "Kata itu udah bentuk perbandingan, nggak perlu \"more\"." },
  { re: /\bi very like\b/i, better: () => "I really like", why: "Bahasa Inggris pakainya \"really like\", bukan \"very like\"." },
  { re: /\bdiscuss about\b/i, better: () => "discuss", why: "\"Discuss\" langsung diikuti topiknya, tanpa \"about\"." },
  { re: /\b(yesterday|last (week|weekend|night|year|month)) i (go|eat|buy|see|meet|watch|play)\b/i, better: (m) => m.replace(/\b(go|eat|buy|see|meet|watch|play)$/i, (v) => ({ go: "went", eat: "ate", buy: "bought", see: "saw", meet: "met", watch: "watched", play: "played" })[v.toLowerCase()] ?? v), why: "Kejadian lampau pakai kata kerja bentuk kedua." },
  { re: /\bdidn't (went|ate|saw|bought|came|did)\b/i, better: (m) => m.replace(/(went|ate|saw|bought|came|did)$/i, (v) => ({ went: "go", ate: "eat", saw: "see", bought: "buy", came: "come", did: "do" })[v.toLowerCase()] ?? v), why: "Setelah \"didn't\" balik ke kata kerja dasar." },
  { re: /\bi am (work|study|live|like|want|go)\b/i, better: (m) => m.replace(/am /i, ""), why: "Kata kerja biasa nggak perlu \"am\" (kecuali pakai -ing)." },
];

export function demoFeedback(transcript: string, topic: string): Feedback {
  const text = transcript.trim();
  const tokens = text.toLowerCase().split(/\s+/).filter(Boolean);
  const unique = new Set(tokens).size;
  const corrections: Feedback["corrections"] = [];
  for (const r of RULES) {
    const m = text.match(r.re);
    if (m) corrections.push({ original: m[0], better: r.better(m[0]), why: r.why });
  }
  const errors = corrections.length;
  const correction = corrections[0] ?? null;
  const longWords = tokens.filter((t) => t.length >= 7).length;
  const variety = tokens.length ? unique / tokens.length : 0;
  const vocab = tokens.length < 8 ? 2 : longWords >= 5 && variety > 0.6 ? 4 : variety > 0.5 ? 3 : 2;
  const grammar = Math.max(2, (tokens.length < 8 ? 3 : 4) - errors);
  const connectors = /\b(because|so|but|however|although|for example|also)\b/i.test(text);
  return {
    grammar,
    vocab,
    strength:
      tokens.length >= 40
        ? "Kamu berani ngomong panjang tanpa berhenti, mantap"
        : connectors
          ? "Kalimatmu udah nyambung pakai kata penghubung"
          : "Kamu berani mulai ngomong, itu langkah paling susah",
    focus: correction
      ? `Pakai "${correction.better}", bukan "${correction.original}"`
      : tokens.length < 25
        ? "Jawab lebih panjang: tambah alasan pakai \"because\""
        : "Pakai kata penghubung biar ceritanya ngalir",
    corrections,
    phrase: /why|should|opinion|better|think/i.test(topic) ? "From my point of view," : "What I like the most is",
    demo: true,
  };
}
