"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { dayKey, lastDays } from "./game";
import { snapshot, useGame } from "./store";
import type { Report } from "./types";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** null = mode lokal: semua progres di perangkat, feed berisi squad demo. */
export const supabase: SupabaseClient | null = URL && ANON ? createClient(URL, ANON) : null;
export const cloudEnabled = Boolean(supabase);

export async function currentUserId(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

export async function sendMagicLink(email: string) {
  if (!supabase) throw new Error("Cloud belum diatur.");
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin + "/profil" } });
  if (error) throw new Error(error.message);
}

export async function signOut() {
  await supabase?.auth.signOut();
}

/** Simpan progres ke cloud. Dipanggil otomatis oleh CloudSync setiap progres berubah, dan sebelum keluar. */
export async function pushState() {
  const uid = await currentUserId();
  if (!supabase || !uid) return;
  const s = snapshot();
  const { error } = await supabase.from("profiles").upsert({
    id: uid,
    name: s.profile.name,
    avatar: s.profile.avatar,
    squad: s.profile.squad,
    xp: s.xp,
    streak: s.streak,
    state: s,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

/** Setelah login: kalau cloud punya progres lebih banyak, pakai itu; kalau tidak, unggah progres perangkat ini. */
export async function syncAfterLogin() {
  const uid = await currentUserId();
  if (!supabase || !uid) return;
  const { data } = await supabase.from("profiles").select("state").eq("id", uid).maybeSingle();
  const remote = data?.state as ReturnType<typeof snapshot> | undefined;
  if (remote?.onboarded && (remote.xp ?? 0) >= useGame.getState().xp) useGame.getState().replaceAll(remote);
  else await pushState();
}

/* ---------- Feed squad ---------- */

interface Row {
  id: string;
  user_id: string;
  payload: Report;
  created_at: string;
  reactions: { user_id: string; emoji: string }[];
  cheers: { name: string; text: string }[];
}

export async function fetchFeed(squad: string): Promise<Report[] | null> {
  const uid = await currentUserId();
  if (!supabase || !uid) return null;
  const { data, error } = await supabase
    .from("reports")
    .select("id,user_id,payload,created_at,reactions(user_id,emoji),cheers(name,text)")
    .eq("squad", squad)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return (data as unknown as Row[]).map((r) => {
    const reactions: Record<string, number> = {};
    for (const x of r.reactions) reactions[x.emoji] = (reactions[x.emoji] ?? 0) + 1;
    return {
      ...r.payload,
      id: r.id,
      userId: r.user_id,
      createdAt: new Date(r.created_at).getTime(),
      reactions,
      mine: r.reactions.filter((x) => x.user_id === uid).map((x) => x.emoji),
      cheers: r.cheers,
    };
  });
}

export async function publishReport(r: Report) {
  const uid = await currentUserId();
  if (!supabase || !uid) return;
  const { reactions: _r, mine: _m, cheers: _c, ...payload } = r;
  void _r;
  void _m;
  void _c;
  await supabase
    .from("reports")
    .upsert({ id: r.id, user_id: uid, squad: useGame.getState().profile.squad, day: r.day, payload }, { onConflict: "user_id,day" });
  await pushState();
}

export async function toggleReaction(reportId: string, emoji: string, on: boolean) {
  const uid = await currentUserId();
  if (!supabase || !uid) return;
  if (on) await supabase.from("reactions").upsert({ report_id: reportId, user_id: uid, emoji });
  else await supabase.from("reactions").delete().match({ report_id: reportId, user_id: uid, emoji });
}

export async function sendCheer(reportId: string, text: string) {
  const uid = await currentUserId();
  if (!supabase || !uid) return;
  await supabase.from("cheers").insert({ report_id: reportId, user_id: uid, name: useGame.getState().profile.name, text });
}

/* ---------- Squad demo (mode lokal) ---------- */

const BOTS = [
  { name: "Nadia", avatar: "🦊", level: "B1" as const, streak: 12 },
  { name: "Rizky", avatar: "🐯", level: "A2" as const, streak: 5 },
  { name: "Salsa", avatar: "🐼", level: "B1" as const, streak: 21 },
  { name: "Bima", avatar: "🐸", level: "A2" as const, streak: 3 },
];

const BOT_LINES = [
  { strength: "Udah berani jawab panjang tanpa nyontek", focus: "Bunyi TH dan V", phrase: "To be honest," },
  { strength: "Shadowing makin mirip aslinya", focus: "Kurangi jeda & kata 'eee'", phrase: "It depends on" },
  { strength: "Kosakata baru kepakai pas ngobrol", focus: "Tenses masa lampau", phrase: "I ended up" },
  { strength: "Konsisten walau cuma 10 menit", focus: "Konsonan akhir jangan ditelan", phrase: "Let me think about it" },
];

function seed(s: string) {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** Laporan bot yang deterministik per hari, supaya feed tidak kosong sebelum cloud dinyalakan. */
export function demoFeed(): Report[] {
  const days = lastDays(3).reverse();
  const out: Report[] = [];
  days.forEach((day, di) => {
    BOTS.forEach((b, bi) => {
      const h = seed(day + b.name);
      if (di === 0 && h % 3 === 0) return;
      const line = BOT_LINES[h % BOT_LINES.length];
      const xp = 40 + (h % 5) * 10;
      out.push({
        id: `bot-${day}-${bi}`,
        userId: `bot-${bi}`,
        name: b.name,
        avatar: b.avatar,
        day,
        streak: Math.max(1, b.streak - di),
        level: b.level,
        activities: [
          { kind: "shadowing", title: "Shadowing", xp: 20 },
          { kind: h % 2 ? "cerita" : "ngobrol", title: h % 2 ? "Cerita 60 Detik" : "Ngobrol Bareng Kak Beo", xp: xp - 20 },
        ],
        totalXp: xp,
        scores: { pronunciation: 3 + (h % 2), fluency: 3 + ((h >> 1) % 2), grammar: 3 + ((h >> 2) % 2), vocab: 3 },
        mood: ["😎 Pede abis", "🙂 Lumayan lah", "😵‍💫 Belepotan tapi gas"][h % 3],
        ...line,
        feedbackApplied: h % 2 === 0,
        createdAt: new Date(day + "T00:00:00").getTime() + (8 + (h % 12)) * 3600000,
        reactions: { "🔥": 1 + (h % 4), "👏": h % 3 },
        mine: [],
        cheers: h % 4 === 0 ? [{ name: BOTS[(bi + 1) % BOTS.length].name, text: "Gas terus! 🔥" }] : [],
        bot: true,
      });
    });
  });
  const now = Date.now();
  return out.filter((r) => r.createdAt <= now || r.day !== dayKey());
}
