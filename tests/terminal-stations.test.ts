import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { stations } from "../lib/palace/stations";
import { slidingDemoMoves, slidingStart, slide, slidingGoal } from "../lib/palace/stations/puzzles";
import { getCheckpointQuestions } from "../lib/palace/questions";
import { isCorrectQuestionAnswer, isValidQuestionAnswer } from "../lib/palace/question-response";
import { startRun, answerCheckpoint, recordRecognition, readState } from "../lib/palace/store";
import { identifyRadioPhoto } from "../lib/palace/radio-recognition";
import { execute } from "../lib/database";
process.env.CULTURE_HUNT_STORAGE = "sqlite";
process.env.CULTURE_HUNT_DATA_DIR = mkdtempSync(join(tmpdir(), "culture-hunt-terminal-"));
delete process.env.OPENAI_API_KEY;

test("reachable sliding shuffle requires legal moves; aircraft requires both assembly and identification", () => {
  assert.equal(slidingDemoMoves.length, 6);
  assert.deepEqual(slidingDemoMoves.reduce((board, index) => slide(board, index)!, slidingStart), slidingGoal);
  const [sliding, timing, ordered, aircraft] = getCheckpointQuestions("rooftop");
  assert.ok(isCorrectQuestionAnswer(sliding, `s ${slidingDemoMoves.join("")}`));
  for (const invalid of ["s 000000", "s 12345678", "solved"]) assert.equal(isCorrectQuestionAnswer(sliding, invalid), false);
  assert.ok(isCorrectQuestionAnswer(aircraft, "j 011323 1"));
  for (const invalid of ["j 01 1", "j 011323 0", 1]) assert.equal(isCorrectQuestionAnswer(aircraft, invalid), false);
  assert.equal(isValidQuestionAnswer(aircraft, "j 091323 1"), false);
  assert.ok(isCorrectQuestionAnswer(timing, "2"));
  assert.equal(isCorrectQuestionAnswer(timing, "4"), false);
  assert.equal(isCorrectQuestionAnswer(ordered, [1, 2, 3, 4, 6, 5]), false);
  assert.ok(isCorrectQuestionAnswer(ordered, [1, 2, 3, 4, 5, 6]));
});

test("bunker grades the three-digit code, decimal tape and Morse word, not retired answers", () => {
  const [code, tape, morse] = getCheckpointQuestions("bunker");
  for (const [question, answer] of [[code, "252"], [tape, "72.5"], [morse, "RADIO"]] as const) {
    assert.ok(isValidQuestionAnswer(question, answer));
    assert.ok(isCorrectQuestionAnswer(question, answer));
  }
  for (const [question, answer] of [[code, "25210"], [tape, [2, 2]], [morse, 1]] as const) {
    const legacy = typeof answer === "object" ? [...answer] : answer;
    assert.equal(isValidQuestionAnswer(question, legacy), false);
    assert.equal(isCorrectQuestionAnswer(question, legacy), false);
  }
  assert.equal(isValidQuestionAnswer(tape, "72.6"), false);
  assert.equal(isCorrectQuestionAnswer(tape, "70"), false);
  const game = stations.bunker.minigames[2];
  assert.equal(game.type, "morse_visual_decode");
  if (game.type === "morse_visual_decode") {
    assert.equal(game.morseConfig.referenceTable.map(item => item.char).join(""), "ABCDEFGHIJKLMNOPQRSTUVWXYZ");
    assert.equal(game.morseConfig.morseCode.split(/\s+/).map(code => game.morseConfig.referenceTable.find(item => item.code === code)?.char).join(""), "RADIO");
  }
});

test("both terminal stations resume, require run-bound artifact proof and award lifetime XP once", async () => {
  const owner = randomUUID();
  for (let round = 0; round < 2; round++) {
    const runId = (await startRun(owner)).activeRunId!;
    for (const id of ["facade", "reception", "cabinet", "rooftop", "bunker"] as const) {
      await recordRecognition(owner, runId, id, "sample", "matched", id);
      const questions = getCheckpointQuestions(id);
      if (id === "rooftop") {
        assert.equal((await answerCheckpoint(owner, runId, id, [6], questions[2].id)).correct, false);
        assert.ok((await readState(owner)).runs[0].visits.rooftop!.attempts.some(attempt => attempt.questionId === questions[2].id && !attempt.correct));
      }
      if (id === "bunker") {
        if (round === 0) {
          const retired = questions.map((q, index) => ({
            ...q, bankVersion: "palace-rooms-v1", solution: ["25210", [2, 2], 1, "verified"][index],
          }));
          await execute("UPDATE visits SET quiz_json = ? WHERE run_id = ? AND checkpoint_id = ?", [JSON.stringify(retired), runId, id]);
          await execute("INSERT INTO attempts(run_id, checkpoint_id, at, answer, answer_json, correct, question_id) VALUES(?, ?, ?, ?, ?, ?, ?)",
            [runId, id, new Date().toISOString(), -1, JSON.stringify("25210"), 1, questions[0].id]);
          const resumed = (await readState(owner)).runs[0].visits.bunker!;
          assert.deepEqual(resumed.quiz.map(q => q.id), questions.map(q => q.id));
          assert.equal(resumed.quiz[1].bankVersion, questions[1].bankVersion);
          assert.ok(resumed.attempts.some(a => a.questionId === questions[0].id && a.correct && a.answer === "25210"));
        }
        assert.equal((await answerCheckpoint(owner, runId, id, "demo", questions[3].id)).correct, false);
        await recordRecognition(owner, runId, id, "sample", "radio:sample", id);
      }
      for (const q of [...questions].reverse()) {
        const answer = q.id === "th-m4-photo-capture-radio" ? "demo" : q.solution!;
        assert.ok((await answerCheckpoint(owner, runId, id, answer, q.id)).correct);
        assert.ok((await readState(owner)).runs[0].visits[id]!.attempts.some(a => a.questionId === q.id && a.correct));
      }
      const q = questions[0];
      const xp = (await readState(owner)).xp;
      await Promise.all([1, 2, 3].map(() => answerCheckpoint(owner, runId, id, q.solution!, q.id)));
      assert.equal((await readState(owner)).xp, xp);
    }
    assert.equal((await readState(owner)).xp, 750);
    assert.equal((await readState(owner)).activeRunId, null);
  }
  assert.equal((await readState(owner)).runs.length, 2);
});

test("radio reference accepts recompression but rejects unrelated checkpoint photos and malformed files", async () => {
  const reference = readFileSync("public/images/stations/tang-ham/m4-may-vo-tuyen-demo.jpg");
  assert.equal((await identifyRadioPhoto(reference)).verified, true);
  assert.equal((await identifyRadioPhoto(await sharp(reference).resize(500).jpeg({ quality: 75 }).toBuffer())).verified, true);
  assert.equal((await identifyRadioPhoto(readFileSync("public/images/palace/bunker.webp"))).verified, false);
  assert.equal((await identifyRadioPhoto(await sharp({ create: { width: 200, height: 200, channels: 3, background: "#777777" } }).png().toBuffer())).verified, false);
  await assert.rejects(() => identifyRadioPhoto(Buffer.from("not an image")));
});

test("terminal configs preserve full supplied stories and disable narration without mounting audio fallback", () => {
  for (const [id, file] of [["rooftop", "01_questions_san_thuong_truc_thang.json"], ["bunker", "02_questions_tang_ham_thong_tin.json"]] as const) {
    const source = JSON.parse(readFileSync(join("docs/codex-stations-4-5", file), "utf8"));
    assert.equal(stations[id].audioEnabled, false);
    assert.deepEqual(stations[id].completion.storyParagraphs, source.completion.storyParagraphs);
    assert.equal(stations[id].minigames.length, 4);
    assert.equal(stations[id].completion.audioSrc, undefined);
    const publicData = JSON.stringify(stations[id]);
    for (const privateKey of ["correctCode", "correctValue", "correctOptionId", "correctAnswerLabel"]) assert.equal(publicData.includes(`"${privateKey}"`), false);
  }
});
