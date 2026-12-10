// Client-safe payload validation. This module must never import grading keys.
import { stations } from "./stations";
import type { PalaceQuestion, QuestionAnswer } from "./question-types";

export function isAnswerEnvelope(value: unknown): value is QuestionAnswer {
  return (Number.isInteger(value) && Number(value) >= 0 && Number(value) < 12)
    || (typeof value === "string" && value.length > 0 && value.length <= 512
      && (/^[\p{L}\p{M}\d\s]+$/u.test(value) || /^\d{1,3}\.\d$/.test(value)))
    || (Array.isArray(value) && value.length > 0 && value.length <= 12
      && value.every(item => Number.isInteger(item) && item >= -180 && item <= 800));
}

export function isValidQuestionAnswer(question: PalaceQuestion, answer: unknown): answer is QuestionAnswer {
  if (!isAnswerEnvelope(answer)) return false;
  const kind = question.kind || "single";
  const size = question.answers.vi.length;
  const game = Object.values(stations).flatMap(station => station.minigames).find(game => game.id === question.id);
  if (game) {
    if (game.type === "sliding_puzzle") return typeof answer === "string" && /^s [0-8]{1,480}$/.test(answer);
    if (game.type === "aircraft_jigsaw_quiz") return typeof answer === "string" && /^j [0-3]{2,480} [0-3]$/.test(answer);
    if (game.type === "ordered_card_flip") return Array.isArray(answer) && answer.length >= 1 && answer.length <= 6 && new Set(answer).size === answer.length && answer.every(n => n >= 1 && n <= 6);
    if (game.type === "timing_pointer_stop") return typeof answer === "string" && game.config.values.map(String).includes(answer);
    if (game.type === "blueprint_passcode_input") return typeof answer === "string" && /^\d+$/.test(answer) && answer.length === game.config.codeLength;
    if (game.type === "morse_visual_decode") return typeof answer === "string" && /^[A-Z]+$/.test(answer) && answer.length === game.morseConfig.encodedWord.length;
    if (game.type === "photo_verify_with_demo") return answer === "verified" || answer === "demo";
    if (game.type === "rebus_word_input") return typeof answer === "string" && /^[\p{L}\p{M}\s]{1,40}$/u.test(answer);
    if (game.type === "image_hotspot") return typeof answer === "number" ? answer < game.config.mobileFallbackChoices.length
      : Array.isArray(answer) && answer.length === 2 && answer.every(n => n >= 0 && n <= 100);
    if (game.type === "interactive_clock_event") return Array.isArray(answer) && answer.length === 2 && game.config.clockHours.includes(answer[0]) && answer[1] >= 0 && answer[1] < game.events.length;
    if (game.type === "number_count_input" || game.type === "ruler_slider") {
      const step = game.type === "ruler_slider" ? game.config.step : 1;
      const format = game.id === "th-m2-rotary-dials" ? /^\d{1,3}(?:\.\d)?$/ : /^\d{1,6}$/;
      return typeof answer === "string" && format.test(answer) && Number(answer) >= game.config.min && Number(answer) <= game.config.max && (Number(answer) - game.config.min) % step === 0;
    }
  }
  if (kind === "alignment") return Array.isArray(answer) && answer.length === 2 && answer.every(n => n >= -180 && n <= 180);
  if (kind === "scale") return Array.isArray(answer) && answer.length === 2 && answer[0] >= 0 && answer[0] < 4 && answer[1] >= 50 && answer[1] <= 800 && answer[1] % 50 === 0;
  if (kind === "number") return typeof answer === "string" && /^\d{1,6}$/.test(answer);
  if (kind === "single") return typeof answer === "number" && answer < size;
  if (!Array.isArray(answer) || answer.some(index => index < 0 || index >= size)) return false;
  if (kind === "match") return answer.length === question.prompts?.vi.length;
  if (new Set(answer).size !== answer.length) return false;
  return kind === "multi" || (kind === "order" && answer.length === size);
}
