export type Level = "A1" | "A2" | "B1" | "B2";

export type ActivityKind =
  | "ngobrol"
  | "cerita"
  | "shadowing"
  | "lidah"
  | "kuping"
  | "lainnya";

/** Skor 1-5, relatif terhadap level belajar, bukan terhadap native speaker. */
export interface Scores {
  pronunciation?: number;
  fluency?: number;
  grammar?: number;
  vocab?: number;
}

export interface ActivityLog {
  id: string;
  kind: ActivityKind;
  title: string;
  xp: number;
  at: number;
  day: string;
  scores?: Scores;
  strength?: string;
  focus?: string;
  phrase?: string;
  feedbackApplied?: boolean;
}

export interface Report {
  id: string;
  userId: string;
  name: string;
  avatar: string;
  day: string;
  streak: number;
  level: Level;
  activities: { kind: ActivityKind; title: string; xp: number }[];
  totalXp: number;
  scores: Scores;
  mood: string;
  strength: string;
  focus: string;
  phrase: string;
  feedbackApplied: boolean;
  createdAt: number;
  reactions: Record<string, number>;
  mine: string[];
  cheers: { name: string; text: string }[];
  bot?: boolean;
}

export interface Profile {
  name: string;
  avatar: string;
  level: Level;
  goal: string;
  dailyGoal: number;
  accent: "en-US" | "en-GB";
  squad: string;
}

export interface Feedback {
  grammar: number;
  vocab: number;
  strength: string;
  focus: string;
  correction: { original: string; better: string; why: string } | null;
  phrase: string;
  demo: boolean;
}

export interface SpeechResult {
  transcript: string;
  confidence: number | null;
  durationMs: number;
}
