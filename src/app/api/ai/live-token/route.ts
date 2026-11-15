import { GoogleGenAI, Modality } from "@google/genai";
import { SCENARIOS } from "@/lib/content";
import { allow, asLevel, clip } from "@/lib/server/guard";
import { livePrompt } from "@/lib/server/llm";

/**
 * Mode Telepon: membuat token ephemeral Gemini Live untuk satu sesi.
 * API key asli tetap di server; browser hanya menerima token sekali pakai
 * yang terkunci ke model, instruksi sistem, dan batas waktu panggilan.
 */
const KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_LIVE_MODEL || "gemini-3.8-live";
const VOICE = process.env.GEMINI_LIVE_VOICE || "Kore";
const MAX_SECONDS = Math.max(60, Math.min(15 * 60, Number(process.env.LIVE_MAX_SECONDS) || 300));

export async function GET() {
  return Response.json({ enabled: Boolean(KEY), maxSeconds: MAX_SECONDS });
}

export async function POST(req: Request) {
  if (!KEY) return Response.json({ error: "Mode Telepon belum dinyalakan (GEMINI_API_KEY kosong)." }, { status: 503 });
  if (!allow(req, 6)) return Response.json({ error: "Udah banyak nelpon nih. Istirahat 10 menit ya." }, { status: 429 });

  const body = await req.json().catch(() => ({}));
  const level = asLevel(body.level);
  const scenario = SCENARIOS[level].find((s) => s.id === body.scenarioId);
  if (!scenario) return Response.json({ error: "Skenario tidak ditemukan." }, { status: 400 });

  try {
    const ai = new GoogleGenAI({ apiKey: KEY, httpOptions: { apiVersion: "v1beta" } });
    const now = Date.now();
    const token = await ai.authTokens.create({
      config: {
        uses: 1,
        // Sesi ditolak setelah batas panggilan (+ sedikit kelonggaran), dan harus dimulai dalam 1 menit.
        expireTime: new Date(now + (MAX_SECONDS + 30) * 1000).toISOString(),
        newSessionExpireTime: new Date(now + 60 * 1000).toISOString(),
        liveConnectConstraints: {
          model: MODEL,
          config: {
            responseModalities: [Modality.AUDIO],
            systemInstruction: livePrompt({
              level,
              role: scenario.role,
              goal: clip(body.goal, 100),
              opener: scenario.opener,
              maxMinutes: Math.round(MAX_SECONDS / 60),
            }),
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
          },
        },
        lockAdditionalFields: [],
      },
    });
    if (!token.name) throw new Error("Token kosong");
    return Response.json({ token: token.name, model: MODEL, maxSeconds: MAX_SECONDS });
  } catch (e) {
    console.error("[faseh] gagal membuat token Gemini Live:", e);
    return Response.json({ error: "Kak Beo nggak bisa ditelepon sekarang. Coba lagi bentar ya." }, { status: 502 });
  }
}
