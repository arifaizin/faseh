"use client";

import { useState } from "react";
import { SpeakDrill } from "@/components/SpeakDrill";
import { Beo, Gate, Screen } from "@/components/ui";
import { ACTIVITIES, SOUND_SETS, type SoundSet } from "@/lib/content";
import { useGame } from "@/lib/store";

export default function Page() {
  return (
    <Gate>
      <Lidah />
    </Gate>
  );
}

function Lidah() {
  const [set, setSet] = useState<SoundSet | null>(null);
  const [suggested] = useState(() => useGame.getState().logs.filter((l) => l.kind === "lidah").length % SOUND_SETS.length);

  if (set) {
    return (
      <Screen title={set.title} back="/latihan">
        <SpeakDrill items={set.items.map((text) => ({ text }))} kind="lidah" title={`Lidah Kepleset: ${set.title}`} baseXp={ACTIVITIES.lidah.xp} tip={<>👅 {set.tip}</>} />
      </Screen>
    );
  }
  return (
    <Screen title="Lidah Kepleset 👅" back="/latihan">
      <div className="space-y-3">
        <Beo>Ini bunyi yang nggak ada di bahasa Indonesia, makanya lidah kita suka kepleset. Pilih satu:</Beo>
        {SOUND_SETS.map((s, i) => (
          <button key={s.key} onClick={() => setSet(s)} className={`card w-full text-left ${i === suggested ? "bg-sun" : ""}`}>
            <div className="font-extrabold">{s.title}</div>
            <div className="text-sm text-ink/70">{s.items.slice(0, 4).join(" · ")}</div>
            {i === suggested && <div className="mt-1 text-xs font-extrabold">👉 Giliran yang ini</div>}
          </button>
        ))}
      </div>
    </Screen>
  );
}
