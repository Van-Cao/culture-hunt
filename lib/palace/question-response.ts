import { isShadowAligned } from "./shadow-alignment";
import { stationAnswerKeys } from "./stations/answers";
import { normalizeStationWord } from "./stations";
import { validSlidingSolution, validAircraftSolution } from "./stations/puzzles";
import type { QuestionAnswer, ScoredQuestion } from "./question-types";
export { isAnswerEnvelope, isValidQuestionAnswer } from "./question-validation";

export function isCorrectQuestionAnswer(question: ScoredQuestion, answer: QuestionAnswer) {
  const station = stationAnswerKeys[question.id];
  if (station?.type === "sliding_puzzle") return typeof answer === "string" && /^s [0-8]{1,480}$/.test(answer) && validSlidingSolution(answer.slice(2));
  if (station?.type === "aircraft_jigsaw_quiz") return typeof answer === "string" && /^j [0-3]{2,480} [0-3]$/.test(answer) && validAircraftSolution(answer.split(" ")[1]) && Number(answer.split(" ")[2]) === station.value;
  if (station?.type === "photo_verify_with_demo") return answer === "verified" || answer === "demo";
  if (station?.type === "rebus_word_input") return typeof answer === "string" && station.values.some(value => normalizeStationWord(value) === normalizeStationWord(answer));
  if (station?.type === "image_hotspot") {
    const r = station.rect;
    return typeof answer === "number" ? answer === station.choice : Array.isArray(answer) && answer.length === 2 && answer[0] >= r.x && answer[0] <= r.x + r.width && answer[1] >= r.y && answer[1] <= r.y + r.height;
  }
  const solution = question.solution ?? question.correct;
  if (question.kind === "alignment") return Array.isArray(answer) && answer.length === 2 && isShadowAligned(answer[0], answer[1]);
  if (question.kind === "number") return Number(answer) === Number(solution);
  if (Array.isArray(answer) && Array.isArray(solution)) {
    const ordered = question.kind !== "multi";
    const a = ordered ? answer : [...answer].sort((x, y) => x - y);
    const b = ordered ? solution : [...solution].sort((x, y) => x - y);
    return a.length === b.length && a.every((item, index) => item === b[index]);
  }
  return answer === solution;
}
