import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID, createHash } from "node:crypto";
import sharp from "sharp";
import { answerCheckpoint, readState, recordRecognition, requireAvailable, startRun } from "../lib/palace/store";
import { getCheckpointQuestions, publicQuestion } from "../lib/palace/questions";
import { isValidQuestionAnswer, isCorrectQuestionAnswer } from "../lib/palace/question-response";
import { normalizeStationWord, stations, stationQuestions, STATION_VERSION } from "../lib/palace/stations";
import { execute } from "../lib/database";
import assets from "../content/palace/stations/assets.json";
import oldBank from "../content/palace/question-bank-v3.json";
import oldAnswers from "../content/palace/question-bank-v3.answers.json";

process.env.CULTURE_HUNT_STORAGE = "sqlite";
process.env.CULTURE_HUNT_DATA_DIR = mkdtempSync(join(tmpdir(), "culture-hunt-rooms-"));

async function solve(owner: string, runId: string, id: "facade" | "reception" | "cabinet") {
  await recordRecognition(owner, runId, id, "sample", "matched", id);
  for (const q of getCheckpointQuestions(id)) await answerCheckpoint(owner, runId, id, q.solution!, q.id);
}
test("room pieces are arbitrary-order, server-gated, reloadable and lifetime rewards are concurrency-safe", async () => {
  const owner = randomUUID(), runId = (await startRun(owner)).activeRunId!;
  await assert.rejects(() => recordRecognition(owner, runId, "cabinet", "sample", "matched", "cabinet"));
  await solve(owner, runId, "facade");
  for (const id of ["reception", "cabinet"] as const) {
    const questions = getCheckpointQuestions(id), before = (await readState(owner)).xp;
    await assert.rejects(() => answerCheckpoint(owner, runId, id, questions[0].solution!, questions[0].id));
    await recordRecognition(owner, runId, id, "sample", "mismatch", id === "reception" ? "cabinet" : "reception");
    assert.equal((await readState(owner)).runs[0].visits[id], undefined);
    await recordRecognition(owner, runId, id, "sample", "matched", id);
    const last = questions[3];
    const wrong = id === "reception" ? [50,30] : [10,2];
    assert.equal((await answerCheckpoint(owner, runId, id, wrong, last.id)).correct, false);
    for (const index of [3,1,2]) await answerCheckpoint(owner, runId, id, questions[index].solution!, questions[index].id);
    const resumed = await readState(owner);
    assert.equal(resumed.xp, before);
    assert.equal(resumed.runs[0].visits[id]!.attempts.length, 4);
    assert.equal(resumed.runs[0].visits[id]!.completedAt, null);
    await assert.rejects(() => requireAvailable(owner, runId, id === "reception" ? "cabinet" : "rooftop"));
    await Promise.all([0,1,2].map(() => answerCheckpoint(owner, runId, id, questions[0].solution!, questions[0].id)));
    const done = await readState(owner);
    assert.equal(done.xp, before + 150);
    assert.equal(done.runs[0].visits[id]!.attempts.length, 5);
    assert.ok(done.runs[0].visits[id]!.completedAt);
    await requireAvailable(owner, runId, id === "reception" ? "cabinet" : "rooftop");
  }
  const replay = (await startRun(owner, true)).activeRunId!;
  for (const id of ["facade", "reception", "cabinet"] as const) await solve(owner, replay, id);
  const saved = await readState(owner);
  assert.equal(saved.xp, 450); assert.equal(saved.runs.length, 2);
  assert.ok(saved.runs.find(run => run.id === runId)?.visits.cabinet?.completedAt);
});
test("all eight supplied answers grade correctly; malformed and near-miss answers cannot unlock pieces", () => {
  const [position, capacity, rebus, hotspot] = getCheckpointQuestions("reception");
  const [microphones, protocol, chairs, clock] = getCheckpointQuestions("cabinet");
  for (const q of [...getCheckpointQuestions("reception"), ...getCheckpointQuestions("cabinet")]) {
    assert.ok(isValidQuestionAnswer(q,q.solution!)); assert.ok(isCorrectQuestionAnswer(q,q.solution!));
    assert.equal("solution" in publicQuestion(q), false);
  }
  for (const text of ["ĐÈN CHÙM", "DEN CHUM", "  đèn   chùm  ", "ĐÈN CHÙM"]) assert.ok(isCorrectQuestionAnswer(rebus,text));
  assert.ok(isCorrectQuestionAnswer(rebus, "chandelier"), "the English rebus answer is accepted");
  assert.equal(normalizeStationWord("đèn chùm"),"DEN CHUM");
  assert.equal(isCorrectQuestionAnswer(rebus,"DEN NHO"),false);
  assert.equal(isValidQuestionAnswer(rebus,"<script>"),false);
  assert.equal(isCorrectQuestionAnswer(position,1),false);
  assert.equal(isCorrectQuestionAnswer(capacity,"400"),false);
  assert.equal(isValidQuestionAnswer(capacity,"501"),false);
  assert.equal(isValidQuestionAnswer(capacity,"500 cats"),false);
  assert.equal(isCorrectQuestionAnswer(hotspot,[71,75]),true);
  assert.equal(isCorrectQuestionAnswer(hotspot,[63,45]),false); // Raised pen is not the inscription.
  assert.equal(isValidQuestionAnswer(hotspot,[101,75]),false);
  assert.equal(isValidQuestionAnswer(hotspot,[71]),false);
  assert.equal(isCorrectQuestionAnswer(hotspot,1),false);
  assert.equal(isCorrectQuestionAnswer(microphones,"010"),true);
  assert.equal(isValidQuestionAnswer(microphones,"0"),false);
  assert.equal(isCorrectQuestionAnswer(protocol,2),false);
  assert.equal(isCorrectQuestionAnswer(chairs,2),true);
  for (const bad of [[8,0],[10,2],[12,0]]) assert.equal(isCorrectQuestionAnswer(clock,bad),false);
  for (const bad of [[9,0],[10,4],[10],0]) assert.equal(isValidQuestionAnswer(clock,bad),false);
});
test("incomplete old room quizzes migrate without losing attempts, while completed snapshots remain intact", async () => {
  const owner = randomUUID(), runId = (await startRun(owner)).activeRunId!;
  await solve(owner,runId,"facade");
  await recordRecognition(owner,runId,"reception","reference","matched","reception");
  const old = oldBank.questions.filter(q => q.checkpointId === "reception").map(q => ({...q,...oldAnswers[q.id as keyof typeof oldAnswers]}));
  await execute("UPDATE visits SET quiz_json = ? WHERE run_id = ? AND checkpoint_id = ?", [JSON.stringify(old),runId,"reception"]);
  await execute("INSERT INTO attempts(run_id,checkpoint_id,at,answer,answer_json,correct,question_id) VALUES(?,?,?,?,?,?,?)",[runId,"reception","2026-12-01",0,"0",1,old[0].id]);
  const migrated = (await readState(owner)).runs[0].visits.reception!;
  assert.equal(migrated.mode,"reference"); assert.equal(migrated.attempts[0].questionId,old[0].id);
  assert.ok(migrated.quiz.every(q => q.bankVersion === STATION_VERSION));
  assert.equal((await readState(owner)).xp,150);
  await execute("UPDATE visits SET quiz_json = ?, completed_at = ? WHERE run_id = ? AND checkpoint_id = ?",[JSON.stringify(old),"2026-12-01",runId,"reception"]);
  assert.equal((await readState(owner)).runs[0].visits.reception!.quiz[0].bankVersion,old[0].bankVersion);
});
test("public station modules omit grading keys and every configured photograph has a credited, intact local file", async () => {
  for (const id of ["reception","cabinet","rooftop","bunker"] as const) {
    const publicData = JSON.stringify(stations[id]);
    for (const secret of ["correctValue","correctOptionId","correctHour","correctEventId","correctHotspotPercent","acceptedAnswers","isCorrect"]) assert.equal(publicData.includes(`\"${secret}\"`),false,secret);
    assert.equal(stationQuestions(id).length,4);
    assert.equal(stations[id].xpReward,150);
    const paths = publicData.match(/\/images\/stations\/[^\"]+/g)!;
    for (const path of paths) assert.ok(path in assets,path);
  }
  for (const [path,entry] of Object.entries(assets)) {
    assert.ok((entry.source.startsWith("https://") || entry.source.startsWith("attachment:")) && entry.credit);
    const data = readFileSync(join(process.cwd(),"public",path));
    assert.equal(createHash("sha256").update(data).digest("hex"),entry.sha256);
    const meta = await sharp(data).metadata(); assert.equal(meta.width,entry.width); assert.equal(meta.height,entry.height);
  }
});
