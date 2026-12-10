import { test } from "node:test";
import assert from "node:assert/strict";
import { checkpointIds } from "../lib/palace/checkpoints";
import type { JourneyRun, PalaceState, Visit } from "../lib/palace/types";
import { cleanKnowledge, cleanQuestion, initialPassportPage, learnMore, passportBadges, passportStamps, reviewPieces } from "../lib/passport/model";

function fixture(completed: number): PalaceState {
  const visits: JourneyRun["visits"] = {};
  for (const [i, id] of checkpointIds.slice(0, completed).entries()) visits[id] = { checkpointId: id, recognizedAt: `2026-11-01T10:0${i}:00Z`, completedAt: `2026-11-01T10:1${i}:00Z`, mode: "sample", attempts: [], quiz: [] } satisfies Visit;
  return { xp: completed * 150, activeRunId: null, discovered: checkpointIds.slice(0, completed), aiAvailable: false, runs: [{ id: "first", startedAt: "2026-11-01T10:00:00Z", status: completed === 5 ? "completed" : "active", completedAt: null, visits }] };
}

test("a replay never moves a stamp's date", () => {
  const state = fixture(2);
  state.runs.unshift({ ...state.runs[0], id: "replay", startedAt: "2026-11-02T10:00:00Z", visits: { facade: { ...state.runs[0].visits.facade!, completedAt: "2026-11-02T10:12:00Z" } } });
  const stamps = passportStamps(state);
  assert.deepEqual(stamps.map(s => s.done), [true, true, false, false, false]);
  assert.equal(stamps[0].at, "2026-11-01T10:10:00Z");
  assert.equal(stamps[2].at, null);
});

test("the passport opens on the cover, the newest stamp, or the last page", () => {
  assert.equal(initialPassportPage(passportStamps(null)), 0);
  assert.equal(initialPassportPage(passportStamps(fixture(3))), 3);
  assert.equal(initialPassportPage(passportStamps(fixture(5))), 6);
});

test("badges follow the number of stamps", () => {
  assert.deepEqual(passportBadges(passportStamps(fixture(0))).map(b => b.earned), [false, false, false]);
  assert.deepEqual(passportBadges(passportStamps(fixture(3))).map(b => b.earned), [true, true, false]);
  assert.deepEqual(passportBadges(passportStamps(fixture(5))).map(b => b.earned), [true, true, true]);
});

test("every stop has four review pieces with images and learn-more content in both languages", () => {
  for (const locale of ["vi", "en"] as const) for (const id of checkpointIds) {
    const pieces = reviewPieces(id, locale);
    assert.equal(pieces.length, 4, `${id} ${locale}`);
    for (const piece of pieces) {
      assert.ok(piece.thumb.startsWith("/images/"), `${id} thumb`);
      assert.ok(piece.question && piece.takeaway && piece.note, `${id} ${piece.label}`);
      assert.doesNotMatch(piece.note, /^(Chính xác|Correct|Exactly|Verified)/);
      assert.doesNotMatch(piece.question, /!$/);
    }
    const more = learnMore(id, locale);
    assert.equal(more.stats.length, 3);
    assert.ok(more.facts.length > 0 && more.look.length > 0);
  }
});

test("game feedback and play instructions are removed from review text", () => {
  assert.equal(cleanKnowledge("Chính xác! Chiếc máy bay là UH-1."), "Chiếc máy bay là UH-1.");
  assert.equal(cleanKnowledge("Radio giữ liên lạc. Hãy tìm nó ở mảnh ghép tiếp theo."), "Radio giữ liên lạc.");
  assert.equal(cleanQuestion("Lật các thẻ theo thứ tự. Nếu lật sai, thẻ sẽ úp lại!"), "Lật các thẻ theo thứ tự.");
  assert.equal(cleanQuestion("Hãy quan sát và cho biết: trên bàn có bao nhiêu micro?"), "Trên bàn có bao nhiêu micro?");
});
