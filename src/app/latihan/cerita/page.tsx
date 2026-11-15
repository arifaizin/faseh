"use client";

import { useEffect, useRef, useState } from "react";
import { FeedbackCard } from "@/components/FeedbackCard";
import { Beo, Done, Gate, Loading, Mic, Screen } from "@/components/ui";
import { getFeedback } from "@/lib/ai";
import { ACTIVITIES, TOPICS } from "@/lib/content";
import { confidenceScore, fluencyScore, metrics, type Metrics } from "@/lib/scoring";
import { useGame, type ActivityOutcome } from "@/lib/store";
import type { Feedback, Scores, SpeechResult } from "@/lib/types";
import { useRecorder } from "@/lib/useRecorder";

export default function Page() {
  return (
    <Gate>
      <Cerita />
    </Gate>
  );
}

const LIMIT = 60;

function Cerita() {
  const profile = useGame((s) => s.profile);
  const addActivity = useGame((s) => s.addActivity);
  const rec = useRecorder();
  const [offer, setOffer] = useState(() => useGame.getState().logs.filter((l) => l.kind === "cerita").length);
  const [topic, setTopic] = useState<string | null>(null);
  const [left, setLeft] = useState(LIMIT);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<{ fb: Feedback; scores: Scores; m: Metrics | null; text: string } | null>(null);
  const [outcome, setOutcome] = useState<ActivityOutcome | null>(null);
  const stopRef = useRef<() => void>(() => {});

  const topics = TOPICS[profile.level];
  const options = [0, 1, 2].map((i) => topics[(offer + i) % topics.length]);
  const live = rec.status === "listening";

  useEffect(() => {
    if (!live) return;
    setLeft(LIMIT);
    const t = setInterval(() => setLeft((x) => x - 1), 1000);
    return () => clearInterval(t);
  }, [live]);

  useEffect(() => {
    if (live && left <= 0) stopRef.current();
  }, [live, left]);

  async function analyze(r: SpeechResult, spoken: boolean) {
    if (!topic) return;
    setBusy(true);
    setErr(null);
    try {
      const focusAreas = useGame.getState().logs.map((l) => l.focus).filter((f): f is string => Boolean(f)).slice(0, 3);
      const fb = await getFeedback({ level: profile.level, goal: profile.goal, topic, transcript: r.transcript, focusAreas });
      const m = spoken ? metrics(r) : null;
      const scores: Scores = { grammar: fb.grammar, vocab: fb.vocab };
      if (m) {
        scores.fluency = fluencyScore(m);
        const p = confidenceScore(r.confidence);
        if (p) scores.pronunciation = p;
      }
      setResult({ fb, scores, m, text: r.transcript });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal minta feedback.");
    } finally {
      setBusy(false);
    }
  }

  async function onStop() {
    const r = await rec.stop();
    if (r) analyze(r, true);
  }
  stopRef.current = onStop;

  function finish() {
    if (!result || !topic) return;
    setOutcome(
      addActivity({
        kind: "cerita",
        title: `Cerita 60 Detik: ${topic}`,
        baseXp: ACTIVITIES.cerita.xp,
        scores: result.scores,
        strength: result.fb.strength,
        focus: result.fb.focus,
        phrase: result.fb.phrase || undefined,
        feedbackApplied: round > 0,
      }),
    );
  }

  function retry() {
    setRound((r) => r + 1);
    setResult(null);
    setTyped("");
  }

  if (outcome) {
    return (
      <Screen title="Cerita 60 Detik ⏱️">
        <Done outcome={outcome} againHref="/latihan" />
      </Screen>
    );
  }

  if (!topic) {
    return (
      <Screen title="Cerita 60 Detik ⏱️" back="/latihan">
        <div className="space-y-3">
          <Beo>Pilih satu topik, lalu ngomong bebas maksimal 1 menit. Nggak ada jawaban salah, yang penting keluar suara.</Beo>
          {options.map((t) => (
            <button key={t} className="card w-full text-left text-lg font-extrabold" onClick={() => setTopic(t)}>
              {t}
            </button>
          ))}
          <button className="w-full text-center text-sm font-bold text-ink/60 underline" onClick={() => setOffer((o) => o + 3)}>
            🎲 Ganti topik
          </button>
        </div>
      </Screen>
    );
  }

  return (
    <Screen title="Cerita 60 Detik ⏱️" back="/latihan">
      <div className="space-y-4">
        <div className="card bg-pink">
          <div className="text-xs font-extrabold uppercase">{round > 0 ? "Ronde 2 · terapkan feedback tadi" : "Topik"}</div>
          <div className="text-lg leading-snug font-extrabold">{topic}</div>
        </div>

        {busy && <Loading text="Kak Beo lagi dengerin ceritamu…" />}
        {err && <div className="card border-bad font-bold text-bad">{err}</div>}

        {!busy && !result && (
          <>
            {live && (
              <div className="text-center">
                <div className={`text-5xl font-extrabold tabular-nums ${left <= 10 ? "text-bad" : ""}`}>0:{String(Math.max(0, left)).padStart(2, "0")}</div>
              </div>
            )}
            {typing ? (
              <div className="space-y-2">
                <textarea
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  rows={5}
                  placeholder="Type your answer in English…"
                  className="w-full rounded-2xl border-2 border-ink bg-white p-3 outline-none focus:ring-4 focus:ring-violet/30"
                />
                <button className="btn w-full bg-lime" disabled={typed.trim().split(/\s+/).length < 5} onClick={() => analyze({ transcript: typed, confidence: null, durationMs: 0 }, false)}>
                  Minta feedback
                </button>
                <p className="text-center text-xs text-ink/60">Versi ketik nggak dapat skor pelafalan & kelancaran.</p>
              </div>
            ) : (
              <Mic rec={rec} onStart={rec.start} onStop={onStop} label="Ketuk, lalu mulai cerita" />
            )}
            {!live && (
              <button className="w-full text-center text-sm font-bold text-ink/60 underline" onClick={() => setTyping((t) => !t)}>
                {typing ? "🎙️ Balik pakai suara" : "⌨️ Lagi nggak bisa ngomong? Ketik aja"}
              </button>
            )}
          </>
        )}

        {result && (
          <>
            <div className="card text-[15px]">
              <div className="mb-1 text-xs font-extrabold text-ink/60 uppercase">Yang kamu bilang</div>“{result.text}”
            </div>
            <FeedbackCard
              fb={result.fb}
              scores={result.scores}
              extra={result.m ? `${result.m.wordCount} kata · ${result.m.wpm} kata/menit · ${result.m.fillers} kata pengisi (um, eee)` : undefined}
            />
            <div className="grid gap-3">
              {round === 0 && (
                <button className="btn bg-violet text-white" onClick={retry}>
                  🔁 Coba lagi pakai feedback ini (+10 XP)
                </button>
              )}
              <button className="btn bg-lime" onClick={finish}>
                Selesai 🎉
              </button>
            </div>
          </>
        )}
      </div>
    </Screen>
  );
}
