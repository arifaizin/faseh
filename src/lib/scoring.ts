import type { SpeechResult } from "./types";

export function words(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** Cocokkan kata target dengan hasil speech-to-text (LCS). Kata yang tidak dikenali = kemungkinan salah ucap. */
export function alignWords(target: string, said: string): { word: string; hit: boolean }[] {
  const display = target.split(/\s+/).filter(Boolean);
  const t = display.map((w) => words(w).join(""));
  const s = words(said);
  const n = t.length;
  const m = s.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = t[i] === s[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const hits = new Array<boolean>(n).fill(false);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (t[i] === s[j]) {
      hits[i] = true;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return display.map((word, k) => ({ word, hit: hits[k] }));
}

export function accuracy(aligned: { hit: boolean }[]): number {
  if (!aligned.length) return 0;
  return aligned.filter((a) => a.hit).length / aligned.length;
}

export const to5 = (ratio: number) => Math.max(1, Math.min(5, Math.round(1 + ratio * 4)));

const FILLERS = /\b(um+|uh+|er+|erm+|hmm+|eee+|emm+|anu|apa ya|you know|i mean)\b/g;

export interface Metrics {
  wordCount: number;
  wpm: number;
  fillers: number;
  seconds: number;
}

export function metrics(r: SpeechResult): Metrics {
  const text = r.transcript.toLowerCase();
  const wc = words(text).length;
  const seconds = Math.max(1, r.durationMs / 1000);
  return {
    wordCount: wc,
    wpm: Math.round((wc / seconds) * 60),
    fillers: (text.match(FILLERS) ?? []).length,
    seconds: Math.round(seconds),
  };
}

/** Kelancaran dari tempo bicara dan kata pengisi. Percakapan natural sekitar 110-160 kata/menit. */
export function fluencyScore(m: Metrics): number {
  let s = m.wpm >= 110 ? 5 : m.wpm >= 85 ? 4 : m.wpm >= 60 ? 3 : m.wpm >= 35 ? 2 : 1;
  const fillerRate = m.wordCount ? m.fillers / m.wordCount : 0;
  if (fillerRate > 0.08) s -= 1;
  if (m.wordCount < 8) s = Math.min(s, 2);
  return Math.max(1, s);
}

/** Proksi pelafalan untuk bicara bebas: tingkat keyakinan mesin speech-to-text. null kalau browser tidak memberi angka. */
export function confidenceScore(c: number | null): number | undefined {
  if (c === null || c <= 0) return undefined;
  return c >= 0.93 ? 5 : c >= 0.86 ? 4 : c >= 0.75 ? 3 : c >= 0.6 ? 2 : 1;
}
