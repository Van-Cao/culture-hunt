import test from "node:test";
import assert from "node:assert/strict";
import { coversGuides, mergeGuides, readGuides } from "../lib/guides";

test("account guide memory only grows and ignores anything malformed", () => {
  assert.deepEqual(readGuides(undefined), { tour: false, intros: [] });
  assert.deepEqual(readGuides({ tour: "yes", intros: ["facade", "facade", "lobby", 3] }), { tour: false, intros: ["facade"] });
  const seen = mergeGuides(mergeGuides(readGuides(null), { tour: true }), { intro: "bunker" });
  assert.deepEqual(seen, { tour: true, intros: ["bunker"] });
  assert.deepEqual(mergeGuides(seen, { intro: "bunker" }), seen);
  assert.deepEqual(mergeGuides(seen, { intro: "lobby" }), seen);
  assert.ok(coversGuides(seen, { tour: true }));
  assert.ok(coversGuides(seen, { intro: "bunker" }));
  assert.ok(!coversGuides(seen, { intro: "facade" }));
});
