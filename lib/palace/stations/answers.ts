// Only imported by server-side grading. Public station data contains no solutions.
import answers from "@/content/palace/stations/answers.json";
import type { PercentRect } from "./types";

export type StationAnswer =
  | { type: "sliding_puzzle" | "timing_pointer_stop" | "ordered_card_flip" | "aircraft_jigsaw_quiz" | "photo_verify_with_demo"; value: string | number | number[] }
  | { type: "blueprint_passcode_input" | "morse_visual_decode"; value: string }
  | { type: "choice_with_visual"; value: number }
  | { type: "ruler_slider" | "number_count_input"; value: string; min: number; max: number; step: number }
  | { type: "rebus_word_input"; values: string[] }
  | { type: "image_hotspot"; rect: PercentRect; choice: number; choices: number }
  | { type: "stepped_slider_choices"; value: number; size: number }
  | { type: "interactive_clock_event"; value: number[]; hours: number[]; events: number };
export const stationAnswerKeys = answers as Record<string, StationAnswer>;
