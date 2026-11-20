"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  FEEDBACK_BONUS,
  FREEZE_PRICE,
  GOAL_COINS,
  MAX_FREEZE,
  avgScores,
  dayDiff,
  dayKey,
  earnedBadges,
  flashMission,
  newSquadCode,
  nextLevel,
  type BoxPrize,
} from "./game";
import type { ActivityKind, ActivityLog, Level, Profile, Report, Scores } from "./types";

export interface ActivityInput {
  kind: ActivityKind;
  title: string;
  baseXp: number;
  scores?: Scores;
  strength?: string;
  focus?: string;
  phrase?: string;
  feedbackApplied?: boolean;
}

export interface ActivityOutcome {
  xp: number;
  notes: string[];
  goalReached: boolean;
  levelUp: Level | null;
  newBadges: string[];
}

interface State {
  onboarded: boolean;
  localId: string;
  profile: Profile;
  xp: number;
  coins: number;
  freezes: number;
  streak: number;
  bestStreak: number;
  lastReportDay: string | null;
  reportCount: number;
  logs: ActivityLog[];
  phrases: string[];
  badges: string[];
  levelSince: number;
  myReports: Report[];
  myReactions: Record<string, string[]>;
  myCheers: Record<string, string[]>;

  finishOnboarding: (p: Profile) => void;
  updateProfile: (p: Partial<Profile>) => void;
  addActivity: (a: ActivityInput) => ActivityOutcome;
  submitReport: (r: Pick<Report, "mood" | "strength" | "focus" | "phrase">, userId?: string) => Report;
  applyPrize: (p: BoxPrize) => void;
  buyFreeze: () => boolean;
  checkStreak: () => void;
  toggleLocalReaction: (reportId: string, emoji: string) => void;
  addLocalCheer: (reportId: string, text: string) => void;
  replaceAll: (s: Partial<State>) => void;
  reset: () => void;
}

const defaults = {
  onboarded: false,
  localId: "",
  profile: { name: "", avatar: "🦜", level: "A2", goal: "pede", dailyGoal: 50, accent: "en-US", squad: "FASEH" } as Profile,
  xp: 0,
  coins: 0,
  freezes: 1,
  streak: 0,
  bestStreak: 0,
  lastReportDay: null as string | null,
  reportCount: 0,
  logs: [] as ActivityLog[],
  phrases: [] as string[],
  badges: [] as string[],
  levelSince: 0,
  myReports: [] as Report[],
  myReactions: {} as Record<string, string[]>,
  myCheers: {} as Record<string, string[]>,
};

export const todayXp = (logs: ActivityLog[], day = dayKey()) =>
  logs.filter((l) => l.day === day).reduce((a, l) => a + l.xp, 0);

export const useGame = create<State>()(
  persist(
    (set, get) => ({
      ...defaults,

      finishOnboarding: (p) => set({ onboarded: true, profile: p, localId: get().localId || crypto.randomUUID() }),

      updateProfile: (p) => set({ profile: { ...get().profile, ...p } }),

      addActivity: (a) => {
        const s = get();
        const day = dayKey();
        const notes: string[] = [];
        let xp = a.baseXp;
        const firstOfKind = !s.logs.some((l) => l.day === day && l.kind === a.kind);
        if (firstOfKind && flashMission(day) === a.kind) {
          xp *= 2;
          notes.push("⚡ Misi Kilat: XP dobel");
        }
        if (a.feedbackApplied) {
          xp += FEEDBACK_BONUS;
          notes.push(`🔁 Feedback diterapkan +${FEEDBACK_BONUS}`);
        }
        const before = todayXp(s.logs, day);
        const goalReached = before < s.profile.dailyGoal && before + xp >= s.profile.dailyGoal;
        if (goalReached) notes.push(`🎯 Target harian tercapai +${GOAL_COINS} koin`);

        const log: ActivityLog = {
          id: crypto.randomUUID(),
          kind: a.kind,
          title: a.title,
          xp,
          at: Date.now(),
          day,
          scores: a.scores,
          strength: a.strength,
          focus: a.focus,
          phrase: a.phrase,
          feedbackApplied: a.feedbackApplied,
        };
        const logs = [log, ...s.logs].slice(0, 300);
        const phrases = a.phrase && !s.phrases.includes(a.phrase) ? [a.phrase, ...s.phrases].slice(0, 100) : s.phrases;
        const totalXp = s.xp + xp;

        const scoredCount = logs.filter((l) => l.scores && Object.keys(l.scores).length > 0).length;
        const levelUp = nextLevel(s.profile.level, logs, s.levelSince);
        const badges = earnedBadges({ xp: totalXp, bestStreak: s.bestStreak, reportCount: s.reportCount, logs, phrases });
        const newBadges = badges.filter((b) => !s.badges.includes(b));

        set({
          logs,
          phrases,
          xp: totalXp,
          coins: s.coins + (goalReached ? GOAL_COINS : 0),
          badges,
          profile: levelUp ? { ...s.profile, level: levelUp } : s.profile,
          levelSince: levelUp ? scoredCount : s.levelSince,
        });
        return { xp, notes, goalReached, levelUp, newBadges };
      },

      submitReport: (r, userId) => {
        const s = get();
        const day = dayKey();
        const todays = s.logs.filter((l) => l.day === day);
        const already = s.lastReportDay === day;
        const streak = already ? s.streak : s.streak + 1;
        const bestStreak = Math.max(s.bestStreak, streak);
        const reportCount = already ? s.reportCount : s.reportCount + 1;
        const report: Report = {
          id: crypto.randomUUID(),
          userId: userId ?? s.localId,
          name: s.profile.name,
          avatar: s.profile.avatar,
          day,
          streak,
          level: s.profile.level,
          activities: todays.map((l) => ({ kind: l.kind, title: l.title, xp: l.xp })).reverse(),
          totalXp: todays.reduce((a, l) => a + l.xp, 0),
          scores: avgScores(todays),
          feedbackApplied: todays.some((l) => l.feedbackApplied),
          createdAt: Date.now(),
          reactions: {},
          mine: [],
          cheers: [],
          ...r,
        };
        const badges = earnedBadges({ xp: s.xp, bestStreak, reportCount, logs: s.logs, phrases: s.phrases });
        set({
          streak,
          bestStreak,
          reportCount,
          lastReportDay: day,
          badges,
          myReports: [report, ...s.myReports.filter((x) => x.day !== day)].slice(0, 60),
        });
        return report;
      },

      applyPrize: (p) => {
        const s = get();
        if (p.type === "coins") set({ coins: s.coins + p.amount });
        else if (p.type === "xp") set({ xp: s.xp + p.amount });
        else set({ freezes: Math.min(MAX_FREEZE, s.freezes + 1) });
      },

      buyFreeze: () => {
        const s = get();
        if (s.coins < FREEZE_PRICE || s.freezes >= MAX_FREEZE) return false;
        set({ coins: s.coins - FREEZE_PRICE, freezes: s.freezes + 1 });
        return true;
      },

      /** Dipanggil saat app dibuka: hari yang bolong ditambal Pelindung Streak, kalau kurang streak padam. */
      checkStreak: () => {
        const s = get();
        if (!s.lastReportDay || s.streak === 0) return;
        const missed = dayDiff(s.lastReportDay, dayKey()) - 1;
        if (missed <= 0) return;
        if (missed <= s.freezes) {
          const d = new Date();
          d.setDate(d.getDate() - 1);
          set({ freezes: s.freezes - missed, lastReportDay: dayKey(d) });
        } else {
          set({ streak: 0 });
        }
      },

      toggleLocalReaction: (id, emoji) => {
        const cur = get().myReactions[id] ?? [];
        const next = cur.includes(emoji) ? cur.filter((e) => e !== emoji) : [...cur, emoji];
        set({ myReactions: { ...get().myReactions, [id]: next } });
      },

      addLocalCheer: (id, text) => {
        const cur = get().myCheers[id] ?? [];
        if (cur.includes(text)) return;
        set({ myCheers: { ...get().myCheers, [id]: [...cur, text] } });
      },

      replaceAll: (s) => set(s),
      reset: () => set({ ...defaults }),
    }),
    {
      name: "faseh-v1",
      // v1: squad bawaan "FASEH" (semua orang satu feed) diganti kode acak per pengguna.
      version: 1,
      migrate: (persisted, version) => {
        const st = persisted as State;
        if (version < 1 && st?.profile?.squad === "FASEH") st.profile = { ...st.profile, squad: newSquadCode() };
        return st;
      },
    },
  ),
);

/** Bagian state yang disinkronkan ke cloud (lihat src/lib/cloud.ts). */
export function snapshot() {
  const s = useGame.getState();
  return {
    onboarded: s.onboarded,
    profile: s.profile,
    xp: s.xp,
    coins: s.coins,
    freezes: s.freezes,
    streak: s.streak,
    bestStreak: s.bestStreak,
    lastReportDay: s.lastReportDay,
    reportCount: s.reportCount,
    logs: s.logs,
    phrases: s.phrases,
    badges: s.badges,
    levelSince: s.levelSince,
  };
}
