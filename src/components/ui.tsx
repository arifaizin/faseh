"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { BADGES, SKILL_LABEL } from "@/lib/game";
import { useGame, type ActivityOutcome } from "@/lib/store";
import type { Scores } from "@/lib/types";
import type { useRecorder } from "@/lib/useRecorder";

const noop = () => () => {};
export const useHydrated = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center bg-ink text-white">
      <div className="text-center">
        <div className="text-6xl">🦜</div>
        <div className="mt-2 text-2xl font-extrabold tracking-tight">Faseh</div>
      </div>
    </div>
  );
}

/** Menunggu state lokal termuat, lalu mengarahkan user baru ke onboarding. */
export function Gate({ children, open }: { children: ReactNode; open?: boolean }) {
  const hydrated = useHydrated();
  const onboarded = useGame((s) => s.onboarded);
  const router = useRouter();
  useEffect(() => {
    if (!hydrated) return;
    if (!onboarded && !open) router.replace("/mulai");
    else useGame.getState().checkStreak();
  }, [hydrated, onboarded, open, router]);
  if (!hydrated || (!onboarded && !open)) return <Splash />;
  return <>{children}</>;
}

const TABS = [
  { href: "/", label: "Hari Ini", emoji: "🏠" },
  { href: "/latihan", label: "Latihan", emoji: "🎙️" },
  { href: "/squad", label: "Squad", emoji: "👥" },
  { href: "/profil", label: "Profil", emoji: "🦜" },
];

export function Screen({ children, title, back, tabs }: { children: ReactNode; title?: string; back?: string; tabs?: boolean }) {
  const path = usePathname();
  return (
    <div className="mx-auto min-h-dvh w-full max-w-md px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-28">
      {(title || back) && (
        <header className="mb-4 flex items-center gap-3">
          {back && (
            <Link href={back} aria-label="Kembali" className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-ink bg-white text-lg font-extrabold">
              ←
            </Link>
          )}
          <h1 className="text-xl font-extrabold tracking-tight">{title}</h1>
        </header>
      )}
      {children}
      {tabs && (
        <nav className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-ink bg-white pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto grid max-w-md grid-cols-4">
            {TABS.map((t) => {
              const on = t.href === "/" ? path === "/" : path.startsWith(t.href);
              return (
                <Link key={t.href} href={t.href} className={`flex flex-col items-center gap-0.5 py-2.5 text-xs font-bold ${on ? "text-violet" : "text-ink/60"}`}>
                  <span className={`text-xl ${on ? "" : "grayscale"}`}>{t.emoji}</span>
                  {t.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}

export function Beo({ children, mood = "🦜" }: { children: ReactNode; mood?: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-ink bg-lime text-2xl">{mood}</div>
      <div className="card relative flex-1 p-3! text-[15px] leading-snug font-medium">{children}</div>
    </div>
  );
}

export function Bar({ value, className = "bg-violet" }: { value: number; className?: string }) {
  return (
    <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-ink bg-white">
      <div className={`h-full ${className} transition-[width] duration-500`} style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}

export function ScoreRows({ scores }: { scores: Scores }) {
  const keys = (Object.keys(SKILL_LABEL) as (keyof Scores)[]).filter((k) => scores[k] !== undefined);
  if (!keys.length) return null;
  return (
    <div className="space-y-1.5">
      {keys.map((k) => {
        const v = Math.round(scores[k] as number);
        return (
          <div key={k} className="flex items-center justify-between text-sm font-bold">
            <span>{SKILL_LABEL[k]}</span>
            <span className="flex items-center gap-1" aria-label={`${v} dari 5`}>
              {[1, 2, 3, 4, 5].map((i) => (
                <span key={i} className={`size-3.5 rounded-full border-2 border-ink ${i <= v ? "bg-violet" : "bg-white"}`} />
              ))}
              <span className="ml-1 w-6 text-right tabular-nums">{v}/5</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

type Rec = ReturnType<typeof useRecorder>;

/** Tombol mic: ketuk untuk mulai, ketuk lagi untuk selesai. */
export function Mic({ rec, onStart, onStop, label = "Ketuk, lalu ngomong" }: { rec: Rec; onStart: () => void; onStop: () => void; label?: string }) {
  const live = rec.status === "listening";
  const busy = rec.status === "starting" || rec.status === "processing";
  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={live ? onStop : onStart}
        aria-label={live ? "Selesai bicara" : "Mulai bicara"}
        className={`grid size-20 place-items-center rounded-full border-2 border-ink text-3xl shadow-[4px_4px_0_var(--color-ink)] transition-transform active:scale-95 disabled:opacity-60 ${live ? "animate-ring bg-bad text-white" : "bg-lime"}`}
      >
        {busy ? "⏳" : live ? "■" : "🎙️"}
      </button>
      <p className="text-sm font-bold text-ink/70">
        {rec.status === "processing" ? "Lagi dengerin rekamanmu…" : rec.status === "starting" ? "Nyalain mic…" : live ? "Ketuk lagi kalau udah selesai" : label}
      </p>
      {live && rec.interim && <p className="w-full rounded-xl bg-ink/5 p-2 text-center text-sm">{rec.interim}</p>}
      {rec.error && <p className="w-full rounded-xl border-2 border-bad bg-white p-2 text-center text-sm font-bold text-bad">{rec.error}</p>}
    </div>
  );
}

/** Layar hasil setelah satu latihan selesai. */
export function Done({ outcome, children, againHref }: { outcome: ActivityOutcome; children?: ReactNode; againHref: string }) {
  const reported = useGame((s) => s.lastReportDay);
  return (
    <div className="space-y-4">
      <div className="card animate-pop bg-lime text-center">
        <div className="text-5xl">🎉</div>
        <div className="mt-1 text-4xl font-extrabold tabular-nums">+{outcome.xp} XP</div>
        {outcome.notes.map((n) => (
          <div key={n} className="mt-1 text-sm font-bold">
            {n}
          </div>
        ))}
      </div>
      {outcome.levelUp && (
        <div className="card animate-pop bg-sun text-center font-bold">
          🚀 Materi kamu naik ke level {outcome.levelUp}! Latihan berikutnya lebih menantang.
        </div>
      )}
      {outcome.newBadges.map((b) => (
        <div key={b} className="card animate-pop flex items-center gap-3 bg-sky">
          <span className="text-3xl">{BADGES[b].emoji}</span>
          <div>
            <div className="text-xs font-bold uppercase">Lencana baru</div>
            <div className="font-extrabold">{BADGES[b].name}</div>
          </div>
        </div>
      ))}
      {children}
      <div className="grid gap-3">
        <Link href="/lapor" className="btn bg-violet text-white">
          {reported ? "Perbarui lapor harian 📋" : "Lapor harian biar streak nyala 🔥"}
        </Link>
        <Link href={againHref} className="btn bg-white">
          Latihan yang lain
        </Link>
      </div>
    </div>
  );
}

export function Loading({ text }: { text: string }) {
  return (
    <div className="card flex items-center gap-3">
      <span className="animate-wiggle text-3xl">🦜</span>
      <span className="font-bold">{text}</span>
    </div>
  );
}
