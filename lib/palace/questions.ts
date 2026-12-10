import { facadeQuestions, FACADE_VERSION } from "./facade-content";
import bank from "@/content/palace/question-bank-v3.json";
import answerKey from "@/content/palace/question-bank-v3.answers.json";
import type { CheckpointId } from "./checkpoints";
import type { ScoredQuestion } from "./question-types";
import { isPuzzleStation, stationBankVersion, stationQuestions } from "./stations";
import { stationAnswerKeys } from "./stations/answers";
export type { PalaceQuestion, ScoredQuestion, QuestionAnswer } from "./question-types";

export const QUESTION_BANK_VERSION = bank.version;
export const checkpointBankVersion = (id: CheckpointId) => id === "facade" ? FACADE_VERSION : isPuzzleStation(id) ? stationBankVersion(id) : QUESTION_BANK_VERSION;
export const QUESTION_BANK_SOURCE = bank.source;
export const questionReview = bank.review;

export function getCheckpointQuestions(checkpointId: CheckpointId): ScoredQuestion[] {
  if (isPuzzleStation(checkpointId)) return stationQuestions(checkpointId).map(q => {
    const key = stationAnswerKeys[q.id];
    const solution = key.type === "aircraft_jigsaw_quiz" ? `j 011323 ${key.value}` : key.type === "rebus_word_input" ? key.values[0] : key.type === "image_hotspot" ? key.choice : key.value;
    return { ...q, correct: typeof solution === "number" ? solution : 0, solution };
  });
  if (checkpointId === "facade") return facadeQuestions.map((q, i) => ({ ...q, correct: 0, solution: [[0, 0], [1, 400], [0, 1, 2, 3], [0, 1]][i] }));
  return bank.questions.filter(question => question.checkpointId === checkpointId).map(question => ({
    ...question, ...answerKey[question.id as keyof typeof answerKey],
  })) as ScoredQuestion[];
}

export function publicQuestion({ correct: _correct, solution: _solution, ...question }: ScoredQuestion) {
  void _correct;
  void _solution;
  return question;
}
