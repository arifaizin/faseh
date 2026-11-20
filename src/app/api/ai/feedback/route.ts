import { allow, asLevel, clip } from "@/lib/server/guard";
import { aiEnabled, chatJson, demoFeedback, feedbackPrompt } from "@/lib/server/llm";
import type { Feedback } from "@/lib/types";

const clamp = (n: unknown) => Math.max(1, Math.min(5, Math.round(Number(n) || 3)));

export async function POST(req: Request) {
  if (!allow(req)) return Response.json({ error: "Kebanyakan request. Istirahat bentar ya." }, { status: 429 });
  const body = await req.json().catch(() => ({}));
  const transcript = clip(body.transcript, 4000);
  const topic = clip(body.topic, 300);
  if (!transcript.trim()) return Response.json({ error: "Transkrip kosong." }, { status: 400 });

  if (aiEnabled()) {
    try {
      const raw = await chatJson<Partial<Feedback>>([
        {
          role: "system",
          content: feedbackPrompt({
            level: asLevel(body.level),
            goal: clip(body.goal, 100),
            topic,
            focusAreas: Array.isArray(body.focusAreas) ? body.focusAreas.slice(0, 3).map((f: unknown) => clip(f, 120)) : [],
          }),
        },
        { role: "user", content: `Transcript:\n${transcript}` },
      ], 1200);
      const list = Array.isArray(raw.corrections) ? raw.corrections : [];
      const seen = new Set<string>();
      const corrections = list
        .filter((c) => c && c.original && c.better)
        .map((c) => ({ original: clip(c.original, 200), better: clip(c.better, 200), why: clip(c.why, 200) }))
        .filter((c) => {
          const key = c.original.trim().toLowerCase();
          if (key === c.better.trim().toLowerCase() || seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .slice(0, 8);
      const out: Feedback = {
        grammar: clamp(raw.grammar),
        vocab: clamp(raw.vocab),
        strength: clip(raw.strength, 200) || "Kamu berani ngomong, lanjutkan",
        focus: clip(raw.focus, 200) || "Coba jawab lebih panjang",
        corrections,
        phrase: clip(raw.phrase, 80),
        phraseUse: clip(raw.phraseUse, 120) || undefined,
        demo: false,
      };
      return Response.json(out);
    } catch (e) {
      console.error("[faseh] feedback AI gagal, pakai mode demo:", e);
    }
  }
  return Response.json(demoFeedback(transcript, topic));
}
