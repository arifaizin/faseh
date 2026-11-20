import { GoogleGenAI, Modality } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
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
/** Jatah panggilan per akun per hari (tanggal WIB). Biaya maksimal per user per hari = DAILY_CALLS × MAX_SECONDS. */
const DAILY_CALLS = Math.max(1, Math.min(50, Number(process.env.LIVE_DAILY_CALLS) || 3));

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SB_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
/** Dengan Supabase: wajib login + kuota per akun. Tanpa Supabase (dev lokal): hanya pembatas per IP. */
const needsLogin = Boolean(SB_URL && SB_ANON);

export async function GET() {
  return Response.json({ enabled: Boolean(KEY), maxSeconds: MAX_SECONDS, dailyCalls: DAILY_CALLS, needsLogin });
}

/** Verifikasi JWT user ke Supabase lalu klaim satu panggilan. */
async function claimCall(req: Request): Promise<{ remaining: number } | Response> {
  const jwt = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!jwt) return Response.json({ error: "Login dulu di Profil buat pakai Mode Telepon.", code: "login" }, { status: 401 });
  const sb = createClient(SB_URL!, SB_ANON!, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: user, error: authErr } = await sb.auth.getUser(jwt);
  if (authErr || !user.user) return Response.json({ error: "Sesi login habis. Login ulang di Profil ya.", code: "login" }, { status: 401 });
  const { data, error } = await sb.rpc("claim_live_call", { max_calls: DAILY_CALLS });
  if (error) {
    console.error("[faseh] gagal klaim kuota telepon:", error);
    return Response.json({ error: "Kak Beo nggak bisa ditelepon sekarang. Coba lagi bentar ya." }, { status: 502 });
  }
  if (typeof data !== "number" || data < 0) {
    return Response.json({ error: `Jatah telepon hari ini (${DAILY_CALLS}x) udah habis. Besok lagi ya, atau latihan lewat chat suara dulu.`, code: "quota" }, { status: 429 });
  }
  return { remaining: data };
}

export async function POST(req: Request) {
  if (!KEY) return Response.json({ error: "Mode Telepon belum dinyalakan (GEMINI_API_KEY kosong)." }, { status: 503 });
  if (!allow(req, 6)) return Response.json({ error: "Udah banyak nelpon nih. Istirahat 10 menit ya." }, { status: 429 });

  const body = await req.json().catch(() => ({}));
  const level = asLevel(body.level);
  const scenario = SCENARIOS[level].find((s) => s.id === body.scenarioId);
  if (!scenario) return Response.json({ error: "Skenario tidak ditemukan." }, { status: 400 });

  let remaining: number | null = null;
  if (needsLogin) {
    const claim = await claimCall(req);
    if (claim instanceof Response) return claim;
    remaining = claim.remaining;
  }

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
    return Response.json({ token: token.name, model: MODEL, maxSeconds: MAX_SECONDS, remaining });
  } catch (e) {
    console.error("[faseh] gagal membuat token Gemini Live:", e);
    return Response.json({ error: "Kak Beo nggak bisa ditelepon sekarang. Coba lagi bentar ya." }, { status: 502 });
  }
}
