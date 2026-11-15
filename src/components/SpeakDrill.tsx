"use client";

import { useState, type ReactNode } from "react";
import { Bar, Done, Mic } from "@/components/ui";
import { accuracy, alignWords, to5 } from "@/lib/scoring";
import { speak } from "@/lib/speech";
import { useGame, type ActivityOutcome } from "@/lib/store";
import type { ActivityKind } from "@/lib/types";
import { useRecorder } from "@/lib/useRecorder";

interface Item {
  text: string;
  id?: string;
}

interface Attempt {
  aligned: { word: string; hit: boolean }[];
  acc: number;
  heard: string;
}

/** Dengar suara native, tirukan, lalu lihat kata mana yang belum kebaca jelas. Dipakai Shadowing dan Lidah Kepleset. */
export function SpeakDrill({ items, kind, title, baseXp, tip }: { items: Item[]; kind: ActivityKind; title: string; baseXp: number; tip?: ReactNode }) {
  const accent = useGame((s) => s.profile.accent);
  const addActivity = useGame((s) => s.addActivity);
  const rec = useRecorder();
  const [idx, setIdx] = useState(0);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [best, setBest] = useState<number[]>([]);
  const [missed, setMissed] = useState<string[]>([]);
  const [improved, setImproved] = useState(false);
  const [selfRate, setSelfRate] = useState(false);
  const [outcome, setOutcome] = useState<ActivityOutcome | null>(null);

  const item = items[idx];

  function record(acc: number, a: Attempt | null) {
    const prev = best[idx];
    if (prev !== undefined && prev < 0.9 && acc > prev) setImproved(true);
    const nb = [...best];
    nb[idx] = Math.max(prev ?? 0, acc);
    setBest(nb);
    setAttempt(a ?? { aligned: item.text.split(/\s+/).map((word) => ({ word, hit: true })), acc, heard: "" });
  }

  async function onStop() {
    const r = await rec.stop();
    if (!r) return;
    const aligned = alignWords(item.text, r.transcript);
    record(accuracy(aligned), { aligned, acc: accuracy(aligned), heard: r.transcript });
  }

  function next() {
    const miss = attempt && attempt.heard ? attempt.aligned.filter((w) => !w.hit).map((w) => w.word.replace(/[^A-Za-z']/g, "").toLowerCase()) : [];
    const allMissed = [...new Set([...missed, ...miss])].filter(Boolean);
    setMissed(allMissed);
    setAttempt(null);
    setSelfRate(false);
    if (idx + 1 < items.length) return setIdx(idx + 1);
    const avg = best.reduce((a, b) => a + b, 0) / Math.max(1, best.length);
    setOutcome(
      addActivity({
        kind,
        title,
        baseXp,
        scores: { pronunciation: to5(avg) },
        strength: avg >= 0.85 ? "Pelafalan jelas, hampir semua kata kebaca" : "Berani nirukan sampai selesai",
        focus: allMissed.length ? `Ulangi kata: ${allMissed.slice(0, 4).join(", ")}` : undefined,
        phrase: kind === "shadowing" ? items[items.length - 1].text : undefined,
        feedbackApplied: improved,
      }),
    );
  }

  if (outcome) {
    return (
      <Done outcome={outcome} againHref="/latihan">
        {missed.length > 0 && (
          <div className="card">
            <div className="font-extrabold">Kata yang perlu diulang</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {missed.map((w) => (
                <button key={w} className="chip" onClick={() => speak(w, { accent, rate: 0.8 })}>
                  🔊 {w}
                </button>
              ))}
            </div>
          </div>
        )}
      </Done>
    );
  }

  const verdict = !attempt ? null : attempt.acc >= 0.9 ? "Mantap, jelas banget! 🔥" : attempt.acc >= 0.6 ? "Dikit lagi. Kata merah belum kebaca jelas." : "Pelan-pelan aja. Dengerin versi 🐢 dulu, terus ulangi.";

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Bar value={idx / items.length} className="bg-lime" />
        <span className="text-sm font-bold tabular-nums">
          {idx + 1}/{items.length}
        </span>
      </div>
      {tip && idx === 0 && !attempt && <div className="card bg-sun text-sm font-medium">{tip}</div>}

      <div className="card space-y-3">
        <p className="text-2xl leading-snug font-extrabold">
          {attempt
            ? attempt.aligned.map((w, i) => (
                <span key={i} className={w.hit ? "text-good" : "text-bad underline decoration-wavy"}>
                  {w.word}{" "}
                </span>
              ))
            : item.text}
        </p>
        {item.id && <p className="text-sm text-ink/60">{item.id}</p>}
        <div className="flex gap-2">
          <button className="chip bg-sky" onClick={() => speak(item.text, { accent })}>
            ▶ Dengar
          </button>
          <button className="chip" onClick={() => speak(item.text, { accent, rate: 0.65 })}>
            🐢 Pelan
          </button>
        </div>
      </div>

      {attempt && (
        <div className="card animate-pop space-y-1">
          <div className="font-extrabold">{verdict}</div>
          {attempt.heard && <div className="text-sm text-ink/60">Yang kedengeran: “{attempt.heard}”</div>}
        </div>
      )}

      <Mic rec={rec} onStart={rec.start} onStop={onStop} label={attempt ? "Ketuk untuk ulangi" : "Dengar dulu, lalu tirukan"} />

      {attempt ? (
        <button className="btn w-full bg-lime" onClick={next}>
          {idx + 1 < items.length ? "Lanjut →" : "Selesai 🎉"}
        </button>
      ) : selfRate ? (
        <div className="card space-y-2">
          <div className="text-sm font-bold">Tirukan dengan suara keras, lalu nilai jujur:</div>
          <div className="grid grid-cols-3 gap-2">
            {[
              ["😵‍💫", "Belepotan", 0.45],
              ["🙂", "Lumayan", 0.72],
              ["😎", "Mirip", 0.95],
            ].map(([e, l, v]) => (
              <button key={l as string} className="rounded-xl border-2 border-ink bg-white py-2 text-sm font-bold" onClick={() => record(v as number, null)}>
                <div className="text-xl">{e}</div>
                {l}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <button className="w-full text-center text-sm font-bold text-ink/60 underline" onClick={() => setSelfRate(true)}>
          Mic bermasalah? Nilai sendiri
        </button>
      )}
    </div>
  );
}
