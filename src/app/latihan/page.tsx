"use client";

import Link from "next/link";
import { Gate, Screen } from "@/components/ui";
import { ACTIVITIES, CORE_KINDS } from "@/lib/content";
import { dayKey, flashMission } from "@/lib/game";
import { useGame } from "@/lib/store";
import type { ActivityKind } from "@/lib/types";

export default function Latihan() {
  return (
    <Gate>
      <List />
    </Gate>
  );
}

function List() {
  const logs = useGame((s) => s.logs);
  const level = useGame((s) => s.profile.level);
  const day = dayKey();
  const flash = flashMission(day);
  const done = new Set(logs.filter((l) => l.day === day).map((l) => l.kind));
  const kinds: ActivityKind[] = [...CORE_KINDS, "lainnya"];
  return (
    <Screen title="Latihan" tabs>
      <p className="mb-4 text-sm font-medium text-ink/70">
        Materi disesuaikan untuk level <b>{level}</b> dan naik otomatis kalau skormu stabil tinggi.
      </p>
      <div className="space-y-3">
        {kinds.map((k) => {
          const a = ACTIVITIES[k];
          const isFlash = k === flash && !done.has(k);
          return (
            <Link key={k} href={a.href} className={`card flex items-center gap-3 ${a.color}`}>
              <span className="text-4xl">{a.emoji}</span>
              <div className="min-w-0 flex-1">
                <div className="leading-tight font-extrabold">{a.name}</div>
                <div className="text-sm opacity-80">{a.desc}</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs font-bold">
                  <span className="rounded-full bg-ink px-2 py-0.5 text-white">{k === "lainnya" ? "5–15 XP" : `${isFlash ? a.xp * 2 : a.xp} XP`}</span>
                  <span className="rounded-full border border-ink bg-white px-2 py-0.5 text-ink">{a.mins}</span>
                  {isFlash && <span className="rounded-full border border-ink bg-sun px-2 py-0.5 text-ink">⚡ Misi Kilat</span>}
                  {done.has(k) && <span className="rounded-full border border-ink bg-white px-2 py-0.5 text-ink">✅ udah</span>}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </Screen>
  );
}
