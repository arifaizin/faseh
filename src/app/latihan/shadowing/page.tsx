"use client";

import { useState } from "react";
import { SpeakDrill } from "@/components/SpeakDrill";
import { Gate, Screen } from "@/components/ui";
import { ACTIVITIES, shadowItems } from "@/lib/content";
import { useGame } from "@/lib/store";

export default function Page() {
  return (
    <Gate>
      <Shadowing />
    </Gate>
  );
}

function Shadowing() {
  // Dihitung sekali saat masuk, supaya daftar kalimat tidak bergeser ketika log bertambah di akhir sesi.
  const [items] = useState(() => {
    const s = useGame.getState();
    const all = shadowItems(s.profile.level);
    const start = (s.logs.filter((l) => l.kind === "shadowing").length * 5) % all.length;
    return Array.from({ length: 5 }, (_, i) => all[(start + i) % all.length]);
  });
  return (
    <Screen title="Shadowing 🦜" back="/latihan">
      <SpeakDrill
        items={items}
        kind="shadowing"
        title="Shadowing"
        baseXp={ACTIVITIES.shadowing.xp}
        tip="Cara mainnya: dengerin, lalu tirukan persis — nada, jeda, dan kecepatannya. Nggak perlu mikir grammar."
      />
    </Screen>
  );
}
