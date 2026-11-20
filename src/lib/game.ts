import { CORE_KINDS } from "./content";
import type { ActivityKind, ActivityLog, Level, Scores } from "./types";

/* ---------- tanggal ---------- */

export function dayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

export function dayDiff(from: string, to: string): number {
  const a = new Date(from + "T00:00:00").getTime();
  const b = new Date(to + "T00:00:00").getTime();
  return Math.round((b - a) / 86400000);
}

export function lastDays(n: number): string[] {
  const out: string[] = [];
  const d = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d);
    x.setDate(d.getDate() - i);
    out.push(dayKey(x));
  }
  return out;
}

/* ---------- pangkat (CD2: Development & Accomplishment) ---------- */

export const RANKS = [
  { xp: 0, name: "Malu-Malu", emoji: "🥚" },
  { xp: 100, name: "Berani Nyoba", emoji: "🐣" },
  { xp: 300, name: "Mulai Nyerocos", emoji: "🐥" },
  { xp: 700, name: "Lancar Jaya", emoji: "🐦" },
  { xp: 1300, name: "Cas-Cis-Cus", emoji: "🦜" },
  { xp: 2200, name: "Faseh Banget", emoji: "🦅" },
  { xp: 3500, name: "Sepuh Faseh", emoji: "👑" },
];

export function rankOf(xp: number) {
  let i = 0;
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1].xp) i++;
  const cur = RANKS[i];
  const next = RANKS[i + 1];
  const progress = next ? (xp - cur.xp) / (next.xp - cur.xp) : 1;
  return { index: i, cur, next, progress };
}

/* ---------- Misi Kilat (CD6: Scarcity) ---------- */

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** Satu aktivitas inti per hari dapat XP dobel, hanya untuk penyelesaian pertama. */
export function flashMission(day: string): ActivityKind {
  return CORE_KINDS[hash(day) % CORE_KINDS.length];
}

/* ---------- skor & personalisasi ---------- */

const SKILLS: (keyof Scores)[] = ["pronunciation", "fluency", "grammar", "vocab"];

export const SKILL_LABEL: Record<keyof Scores, string> = {
  pronunciation: "Pelafalan",
  fluency: "Kelancaran",
  grammar: "Grammar",
  vocab: "Kosakata",
};

export function avgScores(logs: ActivityLog[]): Scores {
  const out: Scores = {};
  for (const k of SKILLS) {
    const vals = logs.map((l) => l.scores?.[k]).filter((v): v is number => typeof v === "number");
    if (vals.length) out[k] = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
  }
  return out;
}

export function weakestSkill(logs: ActivityLog[]): keyof Scores | null {
  const avg = avgScores(logs.slice(0, 20));
  let worst: keyof Scores | null = null;
  for (const k of SKILLS) {
    const v = avg[k];
    if (v !== undefined && (worst === null || v < (avg[worst] as number))) worst = k;
  }
  return worst;
}

const SKILL_TO_KIND: Record<keyof Scores, ActivityKind> = {
  pronunciation: "lidah",
  fluency: "cerita",
  grammar: "ngobrol",
  vocab: "shadowing",
};

/** Rekomendasi latihan berikutnya: Misi Kilat dulu, lalu skill terlemah, lalu yang belum disentuh hari ini. */
export function recommend(logs: ActivityLog[], day: string): { kind: ActivityKind; why: string } {
  const doneToday = new Set(logs.filter((l) => l.day === day).map((l) => l.kind));
  const flash = flashMission(day);
  if (!doneToday.has(flash)) return { kind: flash, why: "Misi Kilat hari ini, XP-nya dobel ⚡" };
  const weak = weakestSkill(logs);
  if (weak && !doneToday.has(SKILL_TO_KIND[weak])) {
    return { kind: SKILL_TO_KIND[weak], why: `${SKILL_LABEL[weak]} kamu paling butuh dilatih` };
  }
  const next = CORE_KINDS.find((k) => !doneToday.has(k));
  if (next) return { kind: next, why: "Belum kamu sentuh hari ini" };
  return { kind: "cerita", why: "Semua udah beres. Mau nambah lagi?" };
}

const ORDER: Level[] = ["A1", "A2", "B1", "B2"];

/**
 * Materi naik level otomatis kalau 8 latihan berskor terakhir rata-ratanya tinggi.
 * Turun level tidak otomatis: itu bikin demotivasi, jadi hanya bisa manual di Profil.
 */
export function nextLevel(level: Level, logs: ActivityLog[], sinceCount: number): Level | null {
  const scored = logs.filter((l) => l.scores && Object.keys(l.scores).length > 0);
  if (scored.length - sinceCount < 8) return null;
  const avg = avgScores(scored.slice(0, 8));
  const vals = Object.values(avg) as number[];
  if (!vals.length) return null;
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  const i = ORDER.indexOf(level);
  if (mean >= 4.2 && i < ORDER.length - 1) return ORDER[i + 1];
  return null;
}

/* ---------- lencana ---------- */

export const BADGES: Record<string, { name: string; emoji: string; desc: string }> = {
  first: { name: "Pecah Telor", emoji: "🐣", desc: "Lapor harian pertama" },
  s3: { name: "3 Hari Nyala", emoji: "🔥", desc: "Streak 3 hari" },
  s7: { name: "Seminggu Gas", emoji: "⚡", desc: "Streak 7 hari" },
  s30: { name: "Sebulan Konsisten", emoji: "🏆", desc: "Streak 30 hari" },
  shadow10: { name: "Beo Sejati", emoji: "🦜", desc: "10 sesi shadowing" },
  talk5: { name: "Tukang Ngobrol", emoji: "💬", desc: "5 sesi ngobrol" },
  retry5: { name: "Anti Baper", emoji: "🛡️", desc: "5 kali nerapin feedback" },
  xp1000: { name: "Seribu XP", emoji: "💎", desc: "Kumpulin 1.000 XP" },
  phr10: { name: "Kolektor Frasa", emoji: "📚", desc: "Koleksi 10 frasa" },
};

export function earnedBadges(s: {
  xp: number;
  bestStreak: number;
  reportCount: number;
  logs: ActivityLog[];
  phrases: string[];
}): string[] {
  const count = (k: ActivityKind) => s.logs.filter((l) => l.kind === k).length;
  const out: string[] = [];
  if (s.reportCount >= 1) out.push("first");
  if (s.bestStreak >= 3) out.push("s3");
  if (s.bestStreak >= 7) out.push("s7");
  if (s.bestStreak >= 30) out.push("s30");
  if (count("shadowing") >= 10) out.push("shadow10");
  if (count("ngobrol") >= 5) out.push("talk5");
  if (s.logs.filter((l) => l.feedbackApplied).length >= 5) out.push("retry5");
  if (s.xp >= 1000) out.push("xp1000");
  if (s.phrases.length >= 10) out.push("phr10");
  return out;
}

/* ---------- Kotak Kejutan (CD7: Unpredictability) ---------- */

export type BoxPrize = { type: "coins"; amount: number } | { type: "xp"; amount: number } | { type: "freeze" };

export function rollBox(): BoxPrize {
  const r = Math.random();
  if (r < 0.08) return { type: "freeze" };
  if (r < 0.35) return { type: "xp", amount: [10, 15, 25][Math.floor(Math.random() * 3)] };
  return { type: "coins", amount: [10, 15, 20, 30, 50][Math.floor(Math.random() * 5)] };
}

export const FREEZE_PRICE = 60;
export const MAX_FREEZE = 2;
export const FEEDBACK_BONUS = 10;
export const GOAL_COINS = 10;

/** Kode squad acak untuk pengguna baru (tanpa huruf/angka yang mirip: 0/O, 1/I/L). */
export function newSquadCode(len = 6): string {
  const abc = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => abc[b % abc.length]).join("");
}
