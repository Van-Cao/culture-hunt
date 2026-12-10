import assert from "node:assert/strict";
import test from "node:test";
import { checkpointIds } from "../lib/palace/checkpoints";
import { cameraForScene, clampCamera, palaceScenes, palaceWorld, sceneVisibility } from "../components/palace/palace-map-scenes";

test("fog reveals the current stop, only previews its successor, and retains discoveries", () => {
  const done = ["facade"] as const;
  assert.equal(sceneVisibility("facade", "reception", done, false), "discovered");
  assert.equal(sceneVisibility("reception", "reception", done, false), "current");
  assert.equal(sceneVisibility("cabinet", "reception", done, false), "preview");
  assert.equal(sceneVisibility("rooftop", "reception", done, false), "hidden");
  assert.equal(sceneVisibility("bunker", "reception", done, false), "hidden");
  assert.equal(sceneVisibility("facade", "facade", [], true), "hidden");
  assert.equal(sceneVisibility("cabinet", "reception", done, true), "hidden");
  assert.equal(sceneVisibility("facade", "bunker", done, true), "discovered");
});

test("detail cameras keep each station readable and its 64px plaque inside common viewports", () => {
  for (const [width, height] of [[944, 516], [626, 516], [352, 475], [322, 430]]) {
    for (const id of checkpointIds) {
      const camera = cameraForScene(id, width, height, 1, false);
      const scene = palaceScenes[id];
      const centerX = camera.x + scene.x * camera.scale;
      const plaqueY = camera.y + (scene.y + 195) * camera.scale;
      assert.ok(centerX - 120 > 0 && centerX + 120 < width, `${id} plaque fits horizontally at ${width}`);
      assert.ok(plaqueY > 0 && plaqueY + 74 < height, `${id} plaque fits vertically at ${height}`);
      const overview = cameraForScene(id, width, height, 1, true);
      assert.ok(camera.scale > overview.scale * 2.5, `${id} opens in detail`);
    }
  }
});

test("pan bounds retain the estate and center axes that are smaller than the viewport", () => {
  for (const [width, height, scale] of [[944, 516, 1], [352, 475, .7], [1920, 1080, .2]]) {
    for (const direction of [-1, 1]) {
      const camera = clampCamera(direction * 100000, direction * 100000, scale, width, height);
      const left = camera.x + palaceWorld.left * scale;
      const right = left + palaceWorld.width * scale;
      const top = camera.y + palaceWorld.top * scale;
      const bottom = top + palaceWorld.height * scale;
      if (palaceWorld.width * scale >= width) assert.ok(left <= .000001 && right >= width - .000001);
      else assert.equal(Math.round(left), Math.round(width - right));
      if (palaceWorld.height * scale >= height) assert.ok(top <= .000001 && bottom >= height - .000001);
      else assert.equal(Math.round(top), Math.round(height - bottom));
    }
  }
});
