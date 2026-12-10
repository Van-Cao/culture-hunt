import type { CheckpointId } from "./checkpoints";
import type { PalaceQuestion } from "./questions";
import type { QuestionAnswer } from "./question-types";

/** "openai" remains for visits recorded before the YOLO model replaced it. */
export type RecognitionMode = "sample" | "reference" | "openai" | "yolo";
export type Attempt = { at: string; answer: QuestionAnswer; correct: boolean; questionId: string };
export type Visit = {
  checkpointId: CheckpointId;
  recognizedAt: string;
  mode: RecognitionMode;
  completedAt: string | null;
  attempts: Attempt[];
  quiz: PalaceQuestion[];
  legacyGameMoves?: number;
};
export type JourneyRun = {
  id: string;
  startedAt: string;
  completedAt: string | null;
  status: "active" | "completed" | "abandoned";
  visits: Partial<Record<CheckpointId, Visit>>;
};
export type PalaceState = {
  runs: JourneyRun[];
  activeRunId: string | null;
  discovered: CheckpointId[];
  xp: number;
  aiAvailable: boolean;
};
export type RecognitionReasonCode =
  | "no_match"
  | "other_checkpoint"
  | "ambiguous"
  | "poor_photo"
  | "ai_unavailable"
  | "too_large"
  | "bad_format"
  | "rate_limited";

export type RecognitionResult = {
  status: "matched" | "mismatch" | "ambiguous" | "unknown";
  checkpointId: CheckpointId | null;
  mode: RecognitionMode;
  reason: string;
  reason_code: RecognitionReasonCode | null;
};
