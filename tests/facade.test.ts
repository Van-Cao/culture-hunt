import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { getCheckpointQuestions, publicQuestion } from "../lib/palace/questions";
import { isCorrectQuestionAnswer, isValidQuestionAnswer } from "../lib/palace/question-response";
import { answerCheckpoint, readState, recordRecognition, requireAvailable, startRun } from "../lib/palace/store";
import { freshDraft, restoreDraft } from "../components/palace/facade/shared";
import { facadeQuestions, FACADE_VERSION } from "../lib/palace/facade-content";

process.env.CULTURE_HUNT_STORAGE = "sqlite";
process.env.CULTURE_HUNT_DATA_DIR = mkdtempSync(join(tmpdir(), "culture-hunt-facade-"));

test("facade pieces may be solved in any order but all four are needed; rewards remain idempotent", async () => {
  const owner = randomUUID();
  const run = (await startRun(owner)).activeRunId!;
  await recordRecognition(owner, run, "facade", "sample", "matched", "facade");
  const questions = getCheckpointQuestions("facade");
  for (const index of [3, 1, 0]) {
    const q = questions[index];
    const answer = q.solution!;
    const result = await answerCheckpoint(owner, run, "facade", answer, q.id);
    assert.equal(result.correct, true);
    assert.equal(result.state.xp, 0);
    await assert.rejects(() => requireAvailable(owner, run, "reception"));
  }
  const resumed = (await readState(owner)).runs[0].visits.facade!;
  assert.equal(resumed.attempts.filter(a => a.correct).length, 3);
  assert.ok(resumed.quiz.every(q => q.bankVersion === FACADE_VERSION));
  const last = questions[2];
  await Promise.all([0, 1].map(() => answerCheckpoint(owner, run, "facade", last.solution!, last.id)));
  const done = await readState(owner);
  assert.equal(done.xp, 150);
  assert.equal(done.runs[0].visits.facade!.attempts.length, 4);
  await requireAvailable(owner, run, "reception");
  const reception = getCheckpointQuestions("reception");
  await recordRecognition(owner, run, "reception", "sample", "matched", "reception");
  assert.equal((await answerCheckpoint(owner, run, "reception", reception[1].solution ?? reception[1].correct, reception[1].id)).correct, true);
});

test("alignment checks both axes and weight submissions require valid material and 50 kg steps", () => {
  const [alignment, scale] = getCheckpointQuestions("facade");
  for (const angle of [[0, 0], [5, -6], [8, 0]]) assert.ok(isValidQuestionAnswer(alignment, angle) && isCorrectQuestionAnswer(alignment, angle));
  for (const angle of [[6, 6], [9, 0], [0, -9]]) assert.equal(isCorrectQuestionAnswer(alignment, angle), false);
  for (const invalid of [[0], [0, 0, 0], [NaN, 0], [181, 0], "0"]) assert.equal(isValidQuestionAnswer(alignment, invalid), false);
  for (const invalid of [[1, 0], [1, 450.5], [1, 401], [4, 400], [-1, 400], [1, 850]]) assert.equal(isValidQuestionAnswer(scale, invalid), false);
  assert.ok(isCorrectQuestionAnswer(scale, [1, 400]));
  assert.equal(isCorrectQuestionAnswer(scale, [0, 400]), false);
  assert.equal(isCorrectQuestionAnswer(scale, [1, 350]), false);
  for (const q of getCheckpointQuestions("facade")) {
    assert.equal("solution" in publicQuestion(q), false);
    assert.equal("correct" in publicQuestion(q), false);
  }
});

test("draft recovery tolerates corrupted storage; browser reveal flags cannot replace server completion", async () => {
  assert.deepEqual(restoreDraft("{broken"), freshDraft());
  assert.deepEqual(restoreDraft(JSON.stringify({ angles: [Infinity, 0], order: [1, 1, 2, 3], weight: 401, slots: [-1, 99] })), freshDraft());
  const original = { ...freshDraft(), material: 1, weight: 400, order: [3, 2, 1, 0], slots: [0, 1], revealed: [facadeQuestions[3].id] };
  assert.deepEqual(restoreDraft(JSON.stringify(original)), original);
  const owner = randomUUID(), run = (await startRun(owner)).activeRunId!;
  await recordRecognition(owner, run, "facade", "sample", "matched", "facade");
  const forged = restoreDraft(JSON.stringify({ revealed: facadeQuestions.map(q => q.id) }));
  assert.equal(forged.revealed.length, 4);
  const state = await readState(owner);
  assert.equal(state.xp, 0);
  assert.equal(state.runs[0].visits.facade!.completedAt, null);
  await assert.rejects(() => requireAvailable(owner, run, "reception"));
});
