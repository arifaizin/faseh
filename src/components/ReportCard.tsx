"use client";

import type { ReactNode } from "react";
import { SKILL_LABEL } from "@/lib/game";
import type { Report, Scores } from "@/lib/types";

const scoreLine = (s: Scores) =>
  (Object.keys(SKILL_LABEL) as (keyof Scores)[])
    .filter((k) => s[k] !== undefined)
    .map((k) => `${SKILL_LABEL[k]} ${Math.round(s[k] as number)}/5`)
    .join(" • ");

const activityLine = (r: Report) => [...new Set(r.activities.map((a) => a.title.split(":")[0]))].join(", ");

/** Versi teks siap tempel, formatnya mengikuti lapor harian Englisssh Academy. */
export function reportText(r: Report): string {
  return [
    `📋 Lapor Harian Faseh · 🔥 Hari ke-${r.streak}`,
    `🎯 Latihan: ${activityLine(r)} (+${r.totalXp} XP)`,
    `🔁 Feedback diterapkan: ${r.feedbackApplied ? "Ya" : "Tidak"}`,
    scoreLine(r.scores) && `⭐ ${scoreLine(r.scores)}`,
    `${r.mood}`,
    `✅ Kekuatan: ${r.strength}`,
    `🔧 Fokus perbaikan: ${r.focus}`,
    r.phrase && `💬 Coba pakai: "${r.phrase}"`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function ReportCard({ r, footer, me }: { r: Report; footer?: ReactNode; me?: boolean }) {
  const scores = scoreLine(r.scores);
  return (
    <article className={`card space-y-2.5 ${me ? "bg-lime/40" : ""}`}>
      <header className="flex items-center gap-2.5">
        <span className="grid size-11 place-items-center rounded-full border-2 border-ink bg-white text-2xl">{r.avatar}</span>
        <div className="min-w-0 flex-1">
          <div className="truncate font-extrabold">
            {r.name} {me && <span className="text-xs font-bold text-ink/60">(kamu)</span>}
          </div>
          <div className="text-xs font-bold text-ink/60">
            Level {r.level} · {r.mood}
          </div>
        </div>
        <span className="chip bg-pink">🔥 {r.streak}</span>
      </header>
      <div className="space-y-1 text-[15px] leading-snug">
        <p>
          🎯 <b>{activityLine(r)}</b> <span className="font-bold text-violet">+{r.totalXp} XP</span>
        </p>
        {scores && <p className="text-sm">⭐ {scores}</p>}
        <p>✅ {r.strength}</p>
        <p>🔧 {r.focus}</p>
        {r.phrase && (
          <p>
            💬 <i>“{r.phrase}”</i>
          </p>
        )}
        {r.feedbackApplied && <p className="text-sm font-bold text-good">🔁 Feedback diterapkan</p>}
      </div>
      {footer}
    </article>
  );
}
