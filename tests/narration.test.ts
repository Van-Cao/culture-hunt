import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import stories from "../content/palace/stories-v3.json";
import manifest from "../public/audio/palace-learning/manifest.json";
import { checkpointIds } from "../lib/palace/checkpoints";

test("all ten published narrations match the bilingual scripts and contain real audio assets", () => {
  assert.equal(manifest.version, stories.version);
  const source = readFileSync("docs/audio-scripts/palace-narration.md", "utf8").replace(/\r\n/g, "\n");
  const sections = source.split(/^## Trạm /m).slice(1);
  for (const id of checkpointIds) for (const locale of ["vi", "en"] as const) {
    const story = stories.stories[id][locale];
    const track = manifest.tracks[id][locale];
    const section = sections.find(part => part.split("\n", 1)[0].includes(`\`${id}\``))!;
    const blocks = section.split(/^### Lời đọc – (?:Tiếng Việt|English)\s*$/m);
    const expected = blocks[locale === "vi" ? 1 : 2].replace(/^---\s*$/m, "").trim()
      .split(/\n[ \t]*\n/).map(p => p.replace(/[ \t]*\[short pause\][ \t]*/g, " ").trim());
    assert.ok(story.title);
    assert.deepEqual(story.paragraphs, expected, `${id}/${locale} transcript must match the script`);
    assert.equal(track.textSha256, createHash("sha256").update(story.paragraphs.join("\n\n")).digest("hex"));
    const file = join(process.cwd(), "public", track.src);
    assert.equal(statSync(file).size, track.bytes);
    assert.ok(track.bytes > 10000 && track.duration >= 30 && track.duration <= 120);
    assert.equal(track.voice, stories.voices[locale]);
    assert.equal(track.provider, "Google Gemini TTS (AI Studio)");
    assert.equal(track.paragraphStarts.length, story.paragraphs.length);
    assert.equal(track.paragraphStarts[0], 0);
    assert.ok(track.paragraphStarts.every((start, i) => start < track.duration && (i === 0 || start > track.paragraphStarts[i - 1])));
    const header = readFileSync(file).subarray(0, 3);
    assert.ok(header.toString() === "ID3" || header[0] === 0xff, "MP3 must contain MPEG frames, not a placeholder response");
  }
});
