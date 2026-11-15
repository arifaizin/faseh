"use client";

import { ScoreRows } from "@/components/ui";
import type { Feedback, Scores } from "@/lib/types";

export function FeedbackCard({ fb, scores, extra }: { fb: Feedback; scores: Scores; extra?: string }) {
  return (
    <div className="space-y-3">
      <div className="card animate-pop space-y-3">
        <ScoreRows scores={scores} />
        {extra && <p className="text-xs text-ink/60">{extra}</p>}
      </div>
      <div className="card bg-lime">
        <div className="text-xs font-extrabold uppercase">✅ Yang udah oke</div>
        <div className="font-bold">{fb.strength}</div>
      </div>
      <div className="card bg-sun">
        <div className="text-xs font-extrabold uppercase">🔧 Fokus perbaikan</div>
        <div className="font-bold">{fb.focus}</div>
        {fb.correction && (
          <div className="mt-2 rounded-xl border-2 border-ink bg-white p-2.5 text-[15px]">
            <div className="text-bad line-through">{fb.correction.original}</div>
            <div className="font-extrabold text-good">{fb.correction.better}</div>
            <div className="mt-1 text-sm text-ink/70">{fb.correction.why}</div>
          </div>
        )}
      </div>
      {fb.phrase && (
        <div className="card bg-sky">
          <div className="text-xs font-extrabold uppercase">💬 Coba pakai</div>
          <div className="text-lg font-extrabold">“{fb.phrase}”</div>
        </div>
      )}
      {fb.demo && <p className="text-center text-xs text-ink/50">Mode demo: feedback berbasis aturan sederhana, belum pakai AI.</p>}
    </div>
  );
}
