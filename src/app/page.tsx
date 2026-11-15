"use client";

import Link from "next/link";
import { Bar, Beo, Gate, Screen } from "@/components/ui";
import { ACTIVITIES, GOALS } from "@/lib/content";
import { dayKey, flashMission, lastDays, rankOf, recommend } from "@/lib/game";
import { todayXp, useGame } from "@/lib/store";

export default function Home() {
  return (
    <Gate>
      <Today />
    </Gate>
  );
}

const DAY_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function Today() {
  const s = useGame();
  const day = dayKey();
  const xpToday = todayXp(s.logs, day);
  const reported = s.lastReportDay === day;
  const hasActivity = s.logs.some((l) => l.day === day);
  const rank = rankOf(s.xp);
  const rec = recommend(s.logs, day);
  const act = ACTIVITIES[rec.kind];
  const flash = flashMission(day);
  const flashDone = s.logs.some((l) => l.day === day && l.kind === flash);
  const reportDays = new Set(s.myReports.map((r) => r.day));
  const goal = GOALS.find((g) => g.id === s.profile.goal);
  const hour = new Date().getHours();

  const beoLine = reported
    ? "Lapor hari ini udah masuk. Streak aman, kamu keren! Mau nambah XP lagi?"
    : hasActivity
      ? "Latihan udah, tinggal lapor harian biar streak-mu nyala 🔥"
      : s.streak > 0 && hour >= 18
        ? `Streak ${s.streak} hari kamu bisa padam malam ini. 5 menit aja, yuk!`
        : `Inget tujuanmu: ${goal?.label.toLowerCase() ?? "fasih ngomong"}. Mulai dari satu latihan dulu.`;

  return (
    <Screen tabs>
      <header className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-ink/60">{hour < 11 ? "Pagi" : hour < 15 ? "Siang" : hour < 19 ? "Sore" : "Malam"},</p>
          <h1 className="text-2xl font-extrabold tracking-tight">
            {s.profile.name} {s.profile.avatar}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="chip bg-sun">🪙 {s.coins}</span>
          <span className={`chip ${s.streak > 0 ? "bg-pink" : ""}`}>🔥 {s.streak}</span>
        </div>
      </header>

      <div className="space-y-4">
        <Beo mood={reported ? "🥳" : "🦜"}>{beoLine}</Beo>

        <section className="card">
          <div className="mb-3 flex justify-between">
            {lastDays(7).map((d) => {
              const on = reportDays.has(d);
              const isToday = d === day;
              return (
                <div key={d} className="flex flex-col items-center gap-1">
                  <span className={`text-[11px] font-bold ${isToday ? "text-violet" : "text-ink/50"}`}>{DAY_NAMES[new Date(d + "T00:00:00").getDay()]}</span>
                  <span className={`grid size-9 place-items-center rounded-full border-2 border-ink text-base ${on ? "bg-pink" : isToday ? "bg-sun" : "bg-white"}`}>{on ? "🔥" : isToday ? "?" : ""}</span>
                </div>
              );
            })}
          </div>
          <div className="mb-1.5 flex items-baseline justify-between text-sm font-bold">
            <span>Target hari ini</span>
            <span className="tabular-nums">
              {xpToday}/{s.profile.dailyGoal} XP
            </span>
          </div>
          <Bar value={xpToday / s.profile.dailyGoal} className="bg-lime" />
          <p className="mt-2 text-xs text-ink/60">🧊 Pelindung streak: {s.freezes} · otomatis kepakai kalau kamu bolong sehari</p>
        </section>

        <Link href={act.href} className={`card block ${act.color}`}>
          <div className="text-xs font-extrabold tracking-wide uppercase opacity-80">Lanjut latihan</div>
          <div className="mt-1 flex items-center gap-3">
            <span className="text-4xl">{act.emoji}</span>
            <div className="flex-1">
              <div className="text-lg leading-tight font-extrabold">{act.name}</div>
              <div className="text-sm opacity-80">{rec.why}</div>
            </div>
            <span className="text-2xl font-extrabold">→</span>
          </div>
        </Link>

        {!flashDone && flash !== rec.kind && (
          <Link href={ACTIVITIES[flash].href} className="card flex items-center gap-3 bg-sun">
            <span className="text-3xl">⚡</span>
            <div className="flex-1">
              <div className="font-extrabold">Misi Kilat: {ACTIVITIES[flash].name}</div>
              <div className="text-sm">XP dobel, cuma sampai tengah malam</div>
            </div>
          </Link>
        )}

        <Link href="/lapor" className={`card flex items-center gap-3 ${reported ? "bg-white" : hasActivity ? "bg-violet text-white" : "bg-white opacity-70"}`}>
          <span className="text-3xl">{reported ? "✅" : "📋"}</span>
          <div className="flex-1">
            <div className="font-extrabold">{reported ? "Lapor harian terkirim" : "Lapor harian"}</div>
            <div className="text-sm opacity-80">{reported ? "Ketuk untuk memperbarui" : hasActivity ? "Tinggal pilih-pilih, 20 detik beres" : "Kebuka setelah 1 latihan"}</div>
          </div>
        </Link>

        <section className="card">
          <div className="flex items-center justify-between">
            <div className="font-extrabold">
              {rank.cur.emoji} {rank.cur.name}
            </div>
            <div className="text-sm font-bold tabular-nums">{s.xp} XP</div>
          </div>
          <div className="mt-2">
            <Bar value={rank.progress} />
          </div>
          {rank.next && (
            <p className="mt-1.5 text-xs text-ink/60">
              {rank.next.xp - s.xp} XP lagi jadi {rank.next.emoji} {rank.next.name}
            </p>
          )}
        </section>
      </div>
    </Screen>
  );
}
