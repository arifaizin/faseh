import { SCENARIOS } from "@/lib/content";
import { allow, asLevel, clip } from "@/lib/server/guard";
import { aiEnabled, chatJson, chatPrompt } from "@/lib/server/llm";

interface Turn {
  role: "user" | "assistant";
  content: string;
}

export async function POST(req: Request) {
  if (!allow(req, 80)) return Response.json({ error: "Kebanyakan request. Istirahat bentar ya." }, { status: 429 });
  const body = await req.json().catch(() => ({}));
  const level = asLevel(body.level);
  const scenario = SCENARIOS[level].find((s) => s.id === body.scenarioId);
  if (!scenario) return Response.json({ error: "Skenario tidak ditemukan." }, { status: 400 });
  const history: Turn[] = (Array.isArray(body.history) ? body.history : [])
    .slice(-12)
    .map((t: Turn) => ({ role: t.role === "assistant" ? "assistant" : "user", content: clip(t.content, 600) }));
  const userTurns = history.filter((t) => t.role === "user").length;
  const turnsLeft = Math.max(0, Number(body.maxTurns ?? 5) - userTurns);

  if (aiEnabled()) {
    try {
      const raw = await chatJson<{ reply?: string; fix?: { better?: string; note?: string } | null }>(
        [{ role: "system", content: chatPrompt({ level, role: scenario.role, goal: clip(body.goal, 100), turnsLeft }) }, ...history],
        300,
      );
      if (raw.reply) {
        const fix = raw.fix?.better ? { better: clip(raw.fix.better, 300), note: clip(raw.fix.note, 160) } : null;
        return Response.json({ reply: clip(raw.reply, 500), fix, demo: false });
      }
    } catch (e) {
      console.error("[faseh] chat AI gagal, pakai mode demo:", e);
    }
  }
  const reply =
    turnsLeft <= 0
      ? "That was a great chat! Thanks for talking with me. See you next time!"
      : scenario.followUps[Math.min(userTurns - 1, scenario.followUps.length - 1)] ?? "Tell me more about that.";
  return Response.json({ reply, fix: null, demo: true });
}
