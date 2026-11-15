"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SttError, startListening, sttEngine, stopSpeaking, type Session } from "./speech";
import type { SpeechResult } from "./types";

export type RecStatus = "idle" | "starting" | "listening" | "processing";

export function useRecorder() {
  const [status, setStatus] = useState<RecStatus>("idle");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const session = useRef<Session | null>(null);

  useEffect(() => () => session.current?.cancel(), []);

  const start = useCallback(async () => {
    setError(null);
    setInterim("");
    stopSpeaking();
    setStatus("starting");
    try {
      session.current = await startListening(setInterim);
      setStatus("listening");
      return true;
    } catch (e) {
      setError(e instanceof SttError ? e.message : "Mikrofon gagal dinyalakan.");
      setStatus("idle");
      return false;
    }
  }, []);

  const stop = useCallback(async (): Promise<SpeechResult | null> => {
    const s = session.current;
    if (!s) return null;
    session.current = null;
    setStatus("processing");
    try {
      const r = await s.stop();
      setStatus("idle");
      if (!r.transcript.trim()) {
        setError("Suaramu nggak kedengeran. Deketin mic, terus coba lagi ya.");
        return null;
      }
      return r;
    } catch (e) {
      setError(e instanceof SttError ? e.message : "Suaramu gagal diproses.");
      setStatus("idle");
      return null;
    }
  }, []);

  return { status, interim, error, start, stop, engine: sttEngine };
}
