import content from "@/content/palace/passport.json";
import { checkpointIds, type CheckpointId } from "@/lib/palace/checkpoints";
import { isPuzzleStation, localizedStation, stations } from "@/lib/palace/stations";
import type { PalaceState } from "@/lib/palace/types";

type Locale = "vi" | "en";
export type PassportStamp = { id: CheckpointId; done: boolean; at: string | null };
/** takeaway: the answer, or the knowledge card heading that states it. */
export type ReviewPiece = { label: string; question: string; takeaway: string; note: string; thumb: string };
export type LearnMore = { stats: [string, string][]; timeline: [string, string, boolean][]; facts: [string, string][]; look: string[] };
export type PassportBadge = { id: "first-stamp" | "halfway" | "palace-explorer"; earned: boolean; progress: number; total: number };

/** Earliest completion of each checkpoint across every run, so replays never move a stamp's date. */
export function passportStamps(state: PalaceState | null): PassportStamp[] {
  return checkpointIds.map(id => {
    const dates = (state?.runs || []).flatMap(run => run.visits[id]?.completedAt ? [run.visits[id]!.completedAt!] : []).sort();
    const done = Boolean(state?.discovered.includes(id));
    return { id, done, at: done ? dates[0] ?? null : null };
  });
}

/** Page to open first: the cover when empty, the last page when complete, otherwise the newest stamp. */
export function initialPassportPage(stamps: PassportStamp[]): number {
  const done = stamps.filter(s => s.done);
  if (!done.length) return 0;
  if (done.length === stamps.length) return stamps.length + 1;
  const newest = [...done].sort((a, b) => (b.at || "").localeCompare(a.at || ""))[0];
  return stamps.findIndex(s => s.id === newest.id) + 1;
}

export function passportBadges(stamps: PassportStamp[]): PassportBadge[] {
  const count = stamps.filter(s => s.done).length;
  return [
    { id: "first-stamp", earned: count >= 1, progress: Math.min(count, 1), total: 1 },
    { id: "halfway", earned: count >= 3, progress: Math.min(count, 3), total: 3 },
    { id: "palace-explorer", earned: count === stamps.length, progress: count, total: stamps.length },
  ];
}

// Knowledge cards were written as in-game feedback ("Correct! …", "Look for it in the next piece").
// In the passport they are read later, so the reactions and play instructions are dropped.
const reactions = /^(Hoàn toàn chính xác|Chính xác|Chuẩn xác|Chuẩn luôn|Đúng|Xác thực thành công|Exactly|Correct|Verified)[!.]\s*/i;
const instructions = /\s*(Chạm vào ảnh[^.]*\.|Hãy tìm nó ở mảnh ghép tiếp theo\.|Tap the photograph[^.]*\.|Look for it in the next [^.]*\.)\s*$/i;
export function cleanKnowledge(text: string) {
  const body = text.replace(reactions, "").replace(instructions, "").trim();
  return body.charAt(0).toUpperCase() + body.slice(1);
}

// Station prompts mix the question with play instructions ("If you flip the wrong card…").
// Keep only the sentence that asks something, without its lead-in ("…cho biết: ").
export function cleanQuestion(text: string) {
  const sentences = text.split(/(?<=[.!?])\s+/).filter(sentence => !sentence.endsWith("!"));
  const asked = sentences.filter(sentence => sentence.endsWith("?")).at(-1);
  const chosen = asked ?? sentences.at(-1) ?? text;
  return asked && chosen.includes(": ") ? chosen.slice(chosen.lastIndexOf(": ") + 2).replace(/^./, c => c.toUpperCase()) : chosen;
}

export function reviewPieces(id: CheckpointId, locale: Locale): ReviewPiece[] {
  const entry = content.stations[id];
  if (!isPuzzleStation(id)) return content.stations.facade.review[locale].map((piece, i) => ({ label: piece.label, question: piece.question, takeaway: piece.answer, note: piece.note, thumb: entry.thumbs[i] }));
  return localizedStation(stations[id], locale).minigames.map((game, i) => ({
    label: game.pieceLabel,
    question: cleanQuestion(game.question),
    takeaway: game.knowledgeCard.title,
    note: cleanKnowledge(game.knowledgeCard.body),
    thumb: entry.thumbs[i],
  }));
}

export function learnMore(id: CheckpointId, locale: Locale): LearnMore {
  return content.stations[id].more[locale] as LearnMore;
}
