"use client";

import { useState } from "react";
import { Beo, Done, Gate, Screen } from "@/components/ui";
import { OTHER_ACTIVITIES } from "@/lib/content";
import { dayKey } from "@/lib/game";
import { useGame, type ActivityOutcome } from "@/lib/store";

export default function Page() {
  return (
    <Gate>
      <Lainnya />
    </Gate>
  );
}

const DAILY_CAP = 3;

function Lainnya() {
  const logs = useGame((s) => s.logs);
  const addActivity = useGame((s) => s.addActivity);
  const [picked, setPicked] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<ActivityOutcome | null>(null);
  const usedToday = logs.filter((l) => l.day === dayKey() && l.kind === "lainnya").length;
  const full = usedToday >= DAILY_CAP;
  const item = OTHER_ACTIVITIES.find((o) => o.id === picked);

  if (outcome) {
    return (
      <Screen title="Aktivitas Lain 🍿">
        <Done outcome={outcome} againHref="/latihan" />
      </Screen>
    );
  }

  return (
    <Screen title="Aktivitas Lain 🍿" back="/latihan">
      <div className="space-y-3">
        <Beo>
          Latihan di luar Faseh tetap dihitung, tapi poinnya lebih kecil dari latihan ngomong. Maksimal {DAILY_CAP} per hari, dan jujur ya 🤞
        </Beo>
        {OTHER_ACTIVITIES.map((o) => (
          <button key={o.id} disabled={full} onClick={() => setPicked(o.id)} className={`card flex w-full items-center gap-3 text-left disabled:opacity-50 ${picked === o.id ? "bg-sun" : ""}`}>
            <span className="text-2xl">{o.emoji}</span>
            <span className="flex-1 font-bold">{o.label}</span>
            <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-bold text-white">{o.xp} XP</span>
          </button>
        ))}
        <p className="text-center text-xs text-ink/60">
          Hari ini: {usedToday}/{DAILY_CAP}
        </p>
        <button
          className="btn w-full bg-lime"
          disabled={!item || full}
          onClick={() => item && setOutcome(addActivity({ kind: "lainnya", title: item.label, baseXp: item.xp }))}
        >
          {full ? "Jatah hari ini udah habis" : "Catat aktivitas"}
        </button>
      </div>
    </Screen>
  );
}
