"use client";

import { supabase } from "./cloud";
import type { Feedback, Level } from "./types";

async function post<T>(url: string, body: unknown, headers: Record<string, string> = {}): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Koneksi ke Kak Beo putus. Coba lagi ya.");
  return data as T;
}

export function getFeedback(p: { level: Level; goal: string; topic: string; transcript: string; focusAreas: string[] }) {
  return post<Feedback>("/api/ai/feedback", p);
}

/** Mode Telepon butuh login: token sesi Supabase dikirim supaya server bisa cek akun & kuota. */
export async function liveToken(p: { level: Level; goal: string; scenarioId: string }) {
  const { data } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
  const jwt = data.session?.access_token;
  return post<{ token: string; model: string; maxSeconds: number; remaining: number | null }>(
    "/api/ai/live-token",
    p,
    jwt ? { Authorization: `Bearer ${jwt}` } : {},
  );
}

export interface ChatReply {
  reply: string;
  fix: { better: string; note: string } | null;
  demo: boolean;
}

export function chatTurn(p: {
  level: Level;
  goal: string;
  scenarioId: string;
  history: { role: "user" | "assistant"; content: string }[];
  maxTurns: number;
}) {
  return post<ChatReply>("/api/ai/chat", p);
}
