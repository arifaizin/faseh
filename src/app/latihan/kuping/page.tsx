"use client";

import { useState } from "react";
import { Bar, Done, Gate, Screen } from "@/components/ui";
import { ACTIVITIES, LISTEN } from "@/lib/content";
import { speak } from "@/lib/speech";
import { useGame, type ActivityOutcome } from "@/lib/store";

export default function Page() {
  return (
    <Gate>
      <Kuping />
    </Gate>
  );
}

function Kuping() {
  const accent = useGame((s) => s.profile.accent);
  const addActivity = useGame((s) => s.addActivity);
  const [items] = useState(() => {
    const s = useGame.getState();
    const all = LISTEN[s.profile.level];
    const start = (s.logs.filter((l) => l.kind === "kuping").length * 5) % all.length;
    return Array.from({ length: 5 }, (_, i) => all[(start + i) % all.length]);
  });
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [played, setPlayed] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [outcome, setOutcome] = useState<ActivityOutcome | null>(null);
  const item = items[idx];

  function play(rate?: number) {
    setPlayed(true);
    speak(item.audio, { accent, rate });
  }

  function pick(i: number) {
    if (picked !== null) return;
    setPicked(i);
    if (i === item.answer) setCorrect((c) => c + 1);
  }

  function next() {
    setPicked(null);
    setPlayed(false);
    if (idx + 1 < items.length) return setIdx(idx + 1);
    setOutcome(
      addActivity({
        kind: "kuping",
        title: `Kuping Native ${correct}/${items.length}`,
        baseXp: ACTIVITIES.kuping.xp,
        strength: correct >= 4 ? "Kuping udah nangkep omongan native" : undefined,
        focus: correct <= 2 ? "Dengerin ulang versi pelan sebelum jawab" : undefined,
      }),
    );
  }

  if (outcome) {
    return (
      <Screen title="Kuping Native 🎧">
        <Done outcome={outcome} againHref="/latihan">
          <div className="card text-center font-extrabold">
            Kamu nangkep {correct} dari {items.length} kalimat
          </div>
        </Done>
      </Screen>
    );
  }

  return (
    <Screen title="Kuping Native 🎧" back="/latihan">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Bar value={idx / items.length} className="bg-sky" />
          <span className="text-sm font-bold tabular-nums">
            {idx + 1}/{items.length}
          </span>
        </div>
        <div className="card flex flex-col items-center gap-3 bg-sky">
          <button onClick={() => play()} aria-label="Putar audio" className="grid size-20 place-items-center rounded-full border-2 border-ink bg-white text-3xl shadow-[4px_4px_0_var(--color-ink)] active:scale-95">
            ▶
          </button>
          <button className="chip" onClick={() => play(0.65)}>
            🐢 Versi pelan
          </button>
          <p className="text-center text-sm font-bold">{played ? "Boleh diputar berkali-kali" : "Putar dulu, tanpa teks ya"}</p>
        </div>
        <p className="text-lg font-extrabold">{item.q}</p>
        <div className="space-y-2">
          {item.options.map((o, i) => {
            const state = picked === null ? "" : i === item.answer ? "bg-lime" : i === picked ? "bg-pink" : "opacity-50";
            return (
              <button key={o} disabled={!played || picked !== null} onClick={() => pick(i)} className={`card w-full text-left font-bold disabled:cursor-default ${state} ${!played ? "opacity-50" : ""}`}>
                {o}
              </button>
            );
          })}
        </div>
        {picked !== null && (
          <>
            <div className="card animate-pop">
              <div className="font-extrabold">{picked === item.answer ? "Bener! 🎯" : "Belum pas. Ini kalimatnya:"}</div>
              <div className="mt-1 text-[15px]">“{item.audio}”</div>
            </div>
            <button className="btn w-full bg-lime" onClick={next}>
              {idx + 1 < items.length ? "Lanjut →" : "Selesai 🎉"}
            </button>
          </>
        )}
      </div>
    </Screen>
  );
}
