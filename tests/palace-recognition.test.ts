import "next/dist/server/node-environment-baseline";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { createRequestStoreForAPI } from "next/dist/server/async-storage/request-store";
import { workAsyncStorage, type WorkStore } from "next/dist/server/app-render/work-async-storage.external";
import { workUnitAsyncStorage } from "next/dist/server/app-render/work-unit-async-storage.external";
import sharp from "sharp";
import { POST } from "../app/api/palace/recognize/route";
import { startRun } from "../lib/palace/store";

process.env.CULTURE_HUNT_STORAGE = "sqlite";
process.env.CULTURE_HUNT_DATA_DIR = mkdtempSync(join(tmpdir(), "culture-hunt-recognition-"));
delete process.env.OPENAI_API_KEY;

const path = "/api/palace/recognize";

function scan(owner: string, body: FormData | string) {
  const request = new NextRequest(`http://localhost${path}`, {
    method: "POST",
    headers: { cookie: `culture-hunt-player=${owner}` },
    body,
  });
  // Supply the same request-scoped cookie context Next provides to a route handler.
  const store = createRequestStoreForAPI(request, { pathname: path }, { tags: [], expirationsByCacheKind: new Map() }, undefined, undefined, undefined);
  return workAsyncStorage.run({ route: path } as WorkStore,
    () => workUnitAsyncStorage.run(store, () => POST(request)));
}

test("recognition routes return stable codes without unlocking on failed scans", async (t) => {
  const owner = randomUUID();
  const { activeRunId } = await startRun(owner);
  assert.ok(activeRunId);
  const unrelated = await sharp({
    create: { width: 80, height: 80, channels: 3, background: "#f000e0" },
  }).png().toBuffer();

  function form(photo: Uint8Array | "facade" | "reception") {
    const data = new FormData();
    data.set("runId", activeRunId!);
    data.set("checkpointId", "facade");
    if (typeof photo === "string") data.set("sampleId", photo);
    else data.set("photo", new File([new Uint8Array(photo)], "test.png", { type: "image/png" }));
    return data;
  }

  await t.test("no_match", async () => {
    const response = await scan(owner, form(unrelated));
    assert.equal(response.status, 200);
    const { recognition, state } = await response.json();
    assert.equal(recognition.reason_code, "no_match");
    assert.equal(recognition.status, "unknown");
    assert.equal(state.runs[0].visits.facade, undefined);
  });

  await t.test("other_checkpoint", async () => {
    const response = await scan(owner, form("reception"));
    assert.equal(response.status, 200);
    const { recognition, state } = await response.json();
    assert.equal(recognition.reason_code, "other_checkpoint");
    assert.equal(recognition.status, "mismatch");
    assert.equal(recognition.checkpointId, "reception");
    assert.equal(state.runs[0].visits.facade, undefined);
  });

  for (const code of ["ambiguous", "ai_unavailable"] as const) {
    await t.test(code, async (mockTest) => {
      process.env.OPENAI_API_KEY = "test-only-key";
      const provider = mockTest.mock.method(globalThis, "fetch", async () => code === "ambiguous"
        ? Response.json({ output: [{ content: [{ type: "output_text",
          text: JSON.stringify({ status: "ambiguous", checkpointId: null, reason: "Test" }),
        }] }] })
        : new Response(null, { status: 503 }));
      try {
        const response = await scan(owner, form(unrelated));
        assert.equal(response.status, 200);
        const { recognition, state } = await response.json();
        assert.equal(recognition.reason_code, code);
        assert.equal(recognition.status, code === "ambiguous" ? "ambiguous" : "unknown");
        assert.equal(state.runs[0].visits.facade, undefined);
        assert.equal(provider.mock.callCount(), 1);
      } finally {
        delete process.env.OPENAI_API_KEY;
      }
    });
  }

  await t.test("too_large", async () => {
    for (const size of [5 * 1024 * 1024 + 1, 6 * 1024 * 1024 + 1]) {
      const response = await scan(owner, form(new Uint8Array(size)));
      assert.equal(response.status, size > 6 * 1024 * 1024 ? 413 : 400);
      assert.equal((await response.json()).reason_code, "too_large");
    }
  });

  await t.test("bad_format", async () => {
    const response = await scan(owner, form(new Uint8Array([1, 2, 3])));
    assert.equal(response.status, 400);
    assert.equal((await response.json()).reason_code, "bad_format");
  });

  await t.test("a matching sample unlocks in sample mode", async () => {
    const response = await scan(owner, form("facade"));
    assert.equal(response.status, 200);
    const { recognition, state } = await response.json();
    assert.equal(recognition.status, "matched");
    assert.equal(recognition.reason_code, null);
    assert.equal(state.runs[0].visits.facade.mode, "sample");
  });
});

test("rate_limited returns the remaining window and accepts requests when it expires", async (t) => {
  const owner = randomUUID();
  let now = Date.now();
  t.mock.method(Date, "now", () => now);
  for (let i = 0; i < 20; i++) assert.equal((await scan(owner, "invalid form")).status, 400);
  now += 42_600;
  const response = await scan(owner, "invalid form");
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("Retry-After"), "18");
  const data = await response.json();
  assert.equal(data.reason_code, "rate_limited");
  assert.equal(data.retryAfterSeconds, 18);
  now += 17_400;
  assert.equal((await scan(owner, "invalid form")).status, 400);
});
