import { stations } from "./configs";
export { stations } from "./configs";
import english from "@/content/palace/stations/en.json";
import terminalEnglish from "@/content/palace/stations/terminal-en.json";
import type { CheckpointId } from "../checkpoints";
import type { PalaceQuestion } from "../question-types";
import type { StationCheckpointId } from "./types";
import type { StationConfig } from "./types";

export const STATION_VERSION = "palace-rooms-v1";
export const stationBankVersion = (id: StationCheckpointId) => id === "bunker" ? "palace-bunker-v2" : STATION_VERSION;
export function isPuzzleStation(id: CheckpointId): id is StationCheckpointId { return id === "reception" || id === "cabinet" || id === "rooftop" || id === "bunker"; }
export function stationText(text: string, locale: "vi" | "en") {
  return locale === "en" ? (terminalEnglish as Record<string, string>)[text] || (english as Record<string, string>)[text] || text : text;
}
export function localizedStation(station: StationConfig, locale: "vi" | "en"): StationConfig {
  if (locale === "vi") return station;
  const translate = (value: unknown): unknown => typeof value === "string" ? stationText(value, locale) : Array.isArray(value) ? value.map(translate) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, translate(entry)])) : value;
  return translate(station) as StationConfig;
}
export function normalizeStationWord(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "D").toUpperCase().trim().replace(/\s+/g, " ");
}
export function stationQuestions(id: StationCheckpointId): PalaceQuestion[] {
  const station = stations[id];
  return station.minigames.map(game => {
    const bilingual = (vi: string) => ({ vi, en: stationText(vi, "en") });
    const options = game.type === "choice_with_visual" || game.type === "aircraft_jigsaw_quiz" ? game.options.map(o => o.label)
      : game.type === "stepped_slider_choices" ? game.steps.map(s => s.description)
      : game.type === "interactive_clock_event" ? game.events.map(e => `${e.timeLabel} — ${e.description}`)
      : game.type === "image_hotspot" ? game.config.mobileFallbackChoices.map(c => c.label) : [game.question];
    return {
      id: game.id, bankVersion: stationBankVersion(id), sourceId: `${station.stationId}:pdf:${game.pieceIndex}`,
      kind: game.type === "choice_with_visual" || game.type === "stepped_slider_choices" ? "single"
        : game.type === "ruler_slider" || game.type === "number_count_input" ? "number"
        : game.type === "rebus_word_input" ? "word" : game.type === "image_hotspot" ? "hotspot" : game.type === "interactive_clock_event" ? "clock" : "word",
      question: bilingual(game.question), answers: { vi: options, en: game.type === "interactive_clock_event" ? game.events.map(e => `${stationText(e.timeLabel, "en")} — ${stationText(e.description, "en")}`) : options.map(o => stationText(o, "en")) },
      hint: bilingual(game.onWrong.message || game.onWrong.firstWrongHint || game.onWrong.defaultMessage || ""),
      explanation: bilingual(game.knowledgeCard.body),
      learning: { title: bilingual(game.pieceLabel), context: bilingual(station.subtitle),
        asset: id === "rooftop" ? "roof" : id, caption: bilingual(station.title), sourceUrl: "https://dinhdoclap.gov.vn/",
        ...(game.pieceIndex === 4 ? { reveal: { kind: "painting" as const, title: bilingual(game.knowledgeCard.title), text: bilingual(game.knowledgeCard.body) } } : {}),
      },
    };
  });
}
