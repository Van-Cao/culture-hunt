"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CheckpointId } from "@/lib/palace/checkpoints";
import type { PalaceState, RecognitionReasonCode, RecognitionResult } from "@/lib/palace/types";
import type { QuestionAnswer } from "@/lib/palace/question-types";

async function json<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...options });
  const data = await response.json();
  if (!response.ok)
    throw new Error(
      data.error || "Không kết nối được. / Connection unavailable.",
    );
  return data;
}
export function usePalaceJourney() {
  const [state, setState] = useState<PalaceState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retrySeconds, setRetrySeconds] = useState(0);
  const [retryUntil, setRetryUntil] = useState(0);
  const recognizing = useRef(false);
  useEffect(() => {
    if (!retryUntil) return;
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((retryUntil - Date.now()) / 1000));
      setRetrySeconds(remaining);
      if (!remaining) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, [retryUntil]);
  const reload = useCallback(async () => {
    try {
      setState(await json<PalaceState>("/api/palace"));
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Connection unavailable",
      );
    }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    json<PalaceState>("/api/palace", { signal: controller.signal })
      .then(setState)
      .catch((cause) => {
        if (!controller.signal.aborted) setError(cause.message);
      });
    return () => controller.abort();
  }, []);
  async function run<T>(action: () => Promise<T & { state: PalaceState }>) {
    setBusy(true);
    setError("");
    try {
      const result = await action();
      setState(result.state);
      return result;
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Connection unavailable",
      );
      return null;
    } finally {
      setBusy(false);
    }
  }
  function start(replay = false) {
    return run(() =>
      json<{ state: PalaceState }>("/api/palace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start", replay }),
      }),
    );
  }
  async function recognize(
    runId: string,
    checkpointId: CheckpointId,
    photo: File | CheckpointId,
  ): Promise<{ recognition: RecognitionResult } | { failure: RecognitionFailure } | null> {
    if (busy || recognizing.current || Date.now() < retryUntil) return null;
    recognizing.current = true;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.set("runId", runId);
      body.set("checkpointId", checkpointId);
      if (typeof photo === "string") body.set("sampleId", photo);
      else body.set("photo", photo);
      const response = await fetch("/api/palace/recognize", { method: "POST", body });
      if (response.status >= 500) return { failure: { code: "connection" } };
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        if (response.status === 429) {
          const seconds = Number(data?.retryAfterSeconds ?? response.headers.get("Retry-After"));
          const wait = Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : 60;
          setRetryUntil(Date.now() + wait * 1000);
          setRetrySeconds(wait);
          return { failure: { code: "rate_limited" } };
        }
        if (data?.reason_code === "too_large" || response.status === 413)
          return { failure: { code: "too_large" } };
        if (data?.reason_code === "bad_format") return { failure: { code: "bad_format" } };
        return { failure: { code: "checkpoint_unavailable" } };
      }
      const result: { state: PalaceState; recognition: RecognitionResult } = await response.json();
      setState(result.state);
      return result;
    } catch {
      return { failure: { code: "connection" } };
    } finally {
      recognizing.current = false;
      setBusy(false);
    }
  }
  function answer(runId: string, checkpointId: CheckpointId, answer: QuestionAnswer, questionId: string) {
    return run(() =>
      json<{ state: PalaceState; correct: boolean }>("/api/palace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "answer", runId, checkpointId, answer, questionId }),
      }),
    );
  }
  return { state, busy, error, reload, start, recognize, answer, retrySeconds };
}

export type RecognitionFailure = {
  code: RecognitionReasonCode | "connection" | "checkpoint_unavailable";
  checkpointId?: CheckpointId | null;
};

export type PalaceGame = ReturnType<typeof usePalaceJourney>;
