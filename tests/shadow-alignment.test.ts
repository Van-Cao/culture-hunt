import {test} from "node:test";
import assert from "node:assert/strict";
import { normalizeAngle, shadowDistance, isShadowAligned } from "../lib/palace/shadow-alignment";
import { getCheckpointQuestions } from "../lib/palace/questions";
import { isCorrectQuestionAnswer, isValidQuestionAnswer } from "../lib/palace/question-response";

test("rotation wraps through either seam and remains equivalent after complete revolutions",()=>{
 for(const value of [-721,-540,-181,-180,-179,0,179,180,181,540,721]){
  const n=normalizeAngle(value);assert.ok(n>=-180&&n<180);
  assert.equal(normalizeAngle(value+360),n);assert.equal(normalizeAngle(value-360),n);
 }
 assert.equal(normalizeAngle(181),-179);assert.equal(normalizeAngle(-181),179);
 assert.equal(shadowDistance(360,-720),0);
});
test("a diagonal outside the eight-degree radius cannot pass even if each axis is close",()=>{
 const q=getCheckpointQuestions("facade")[0];
 for(const answer of [[0,0],[8,0],[0,-8],[5,-6]])assert.ok(isShadowAligned(answer[0],answer[1])&&isCorrectQuestionAnswer(q,answer));
 for(const answer of [[6,6],[0,9],[9,0],[0,180],[180,0]]){
  assert.ok(isValidQuestionAnswer(q,answer));assert.equal(isCorrectQuestionAnswer(q,answer),false);
 }
});
