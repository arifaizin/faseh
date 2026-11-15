"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ReportCard, reportText } from "@/components/ReportCard";
import { Beo, Gate, Screen } from "@/components/ui";
import { publishReport } from "@/lib/cloud";
import { FOCUS_PRESETS, MOODS, STRENGTH_PRESETS } from "@/lib/content";
import { avgScores, dayKey, rollBox, type BoxPrize } from "@/lib/game";
import { useGame } from "@/lib/store";
import type { Report } from "@/lib/types";

export default function Page() {
  return (
    <Gate>
      <Lapor />
    </Gate>
  );
}

const uniq = (xs: (string | undefined)[]) => [...new Set(xs.filter((x): x is string => Boolean(x)))];

function Chips({ options, value, onPick }: { options: string[]; value: string; onPick: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o} onClick={() => onPick(o)} className={`chip text-left ${value === o ? "chip-on" : ""}`}>
          {o}
        </button>
      ))}
    </div>
  );
}

function Lapor() {
  const router = useRouter();
  const s = useGame();
  const day = dayKey();
  const todays = useMemo(() => s.logs.filter((l) => l.day === day), [s.logs, day]);
  const already = s.lastReportDay === day;

  const strengths = uniq([...todays.map((l) => l.strength), ...STRENGTH_PRESETS]).slice(0, 6);
  const focuses = uniq([...todays.map((l) => l.focus), ...FOCUS_PRESETS]).slice(0, 6);
  const phrases = uniq([...todays.map((l) => l.phrase), ...s.phrases]).slice(0, 4);

  const [mood, setMood] = useState(MOODS[1]);
  const [strength, setStrength] = useState(strengths[0]);
  const [focus, setFocus] = useState(focuses[0]);
  const [phrase, setPhrase] = useState(phrases[0] ?? "");
  const [sent, setSent] = useState<Report | null>(null);
  const [prize, setPrize] = useState<BoxPrize | null>(null);
  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!todays.length) {
    return (
      <Screen title="Lapor Harian 📋" back="/">
        <div className="space-y-4">
          <Beo mood="🤨">Belum ada yang bisa dilaporin nih. Satu latihan dulu, 3 menit juga jadi.</Beo>
          <Link href="/latihan" className="btn w-full bg-lime">
            Latihan sekarang
          </Link>
        </div>
      </Screen>
    );
  }

  const preview: Report = {
    id: "preview",
    userId: s.localId,
    name: s.profile.name,
    avatar: s.profile.avatar,
    day,
    streak: already ? s.streak : s.streak + 1,
    level: s.profile.level,
    activities: todays.map((l) => ({ kind: l.kind, title: l.title, xp: l.xp })).reverse(),
    totalXp: todays.reduce((a, l) => a + l.xp, 0),
    scores: avgScores(todays),
    mood,
    strength,
    focus,
    phrase,
    feedbackApplied: todays.some((l) => l.feedbackApplied),
    createdAt: 0,
    reactions: {},
    mine: [],
    cheers: [],
  };

  function submit() {
    const wasReported = already;
    const report = s.submitReport({ mood, strength, focus, phrase });
    publishReport(report).catch(() => {});
    setSent(report);
    if (!wasReported) setPrize(rollBox());
  }

  function openBox() {
    if (!prize || opened) return;
    s.applyPrize(prize);
    setOpened(true);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(reportText(sent ?? preview));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  }

  if (sent) {
    return (
      <Screen title="Lapor terkirim ✅">
        <div className="space-y-4">
          <div className="card animate-pop bg-pink text-center">
            <div className="text-6xl">🔥</div>
            <div className="text-3xl font-extrabold">Streak {sent.streak} hari</div>
            <div className="text-sm font-bold">{prize ? "Api kamu nyala lagi. Sampai ketemu besok!" : "Laporan hari ini diperbarui"}</div>
          </div>
          {prize && (
            <button onClick={openBox} className="card w-full bg-sun text-center">
              {opened ? (
                <div className="animate-pop">
                  <div className="text-5xl">{prize.type === "coins" ? "🪙" : prize.type === "xp" ? "✨" : "🧊"}</div>
                  <div className="text-xl font-extrabold">
                    {prize.type === "coins" ? `+${prize.amount} koin` : prize.type === "xp" ? `+${prize.amount} XP bonus` : "Pelindung Streak!"}
                  </div>
                </div>
              ) : (
                <>
                  <div className="animate-wiggle text-6xl">🎁</div>
                  <div className="font-extrabold">Kotak Kejutan — ketuk buat buka</div>
                </>
              )}
            </button>
          )}
          <button className="btn w-full bg-white" onClick={copy}>
            {copied ? "Tersalin ✅" : "Salin teks laporan"}
          </button>
          <button className="btn w-full bg-violet text-white" onClick={() => router.push("/squad")}>
            Lihat squad 👥
          </button>
        </div>
      </Screen>
    );
  }

  return (
    <Screen title="Lapor Harian 📋" back="/">
      <div className="space-y-5">
        <Beo>Aktivitas & skor udah aku isiin. Kamu tinggal pilih-pilih, nggak perlu ngetik.</Beo>
        <section>
          <h2 className="mb-2 font-extrabold">Gimana rasanya hari ini?</h2>
          <Chips options={MOODS} value={mood} onPick={setMood} />
        </section>
        <section>
          <h2 className="mb-2 font-extrabold">✅ Yang paling oke</h2>
          <Chips options={strengths} value={strength} onPick={setStrength} />
        </section>
        <section>
          <h2 className="mb-2 font-extrabold">🔧 Fokus perbaikan besok</h2>
          <Chips options={focuses} value={focus} onPick={setFocus} />
        </section>
        {phrases.length > 0 && (
          <section>
            <h2 className="mb-2 font-extrabold">💬 Frasa yang mau kamu pakai</h2>
            <Chips options={phrases} value={phrase} onPick={setPhrase} />
          </section>
        )}
        <section>
          <h2 className="mb-2 font-extrabold">Pratinjau</h2>
          <ReportCard r={preview} me />
        </section>
        <button className="btn w-full bg-violet text-white" onClick={submit}>
          {already ? "Perbarui laporan" : "Kirim ke squad 🔥"}
        </button>
      </div>
    </Screen>
  );
}
