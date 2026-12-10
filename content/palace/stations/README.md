# Reception Hall and Cabinet Room question sets

## Integration

- The attached `01_questions_phong_khanh_tiet.json` and `02_questions_phong_noi_cac.json` were converted into the typed [station configs](../../../lib/palace/stations/configs.ts). They retain the supplied question IDs, wording, hints, knowledge cards and Vietnamese story paragraphs.
- Source slugs `phong-khanh-tiet` and `phong-noi-cac` map to existing checkpoint IDs `reception` and `cabinet`. No new routes or duplicate checkpoints were introduced.
- The public discriminated union is in [types.ts](../../../lib/palace/stations/types.ts). Grading keys are kept separately in [answers.json](./answers.json), imported only by server grading. The same server transaction, recognition gate and lifetime award table used by the façade are retained.
- Both rooms accept any piece order. New visits use `palace-rooms-v1`. Unfinished earlier quizzes migrate without deleting recognition or attempts. Completed snapshots and earlier runs remain intact.
- A correct answer is persisted server-side immediately. Clicking Reveal writes the browser reveal list synchronously, before the animation. Browser reveal flags are intersected with server-correct question IDs; they cannot award XP or bypass grading.
- Reopening a completed room from the story’s review action restores its four cards and submitted control values. Older completed snapshots expose review cards without trying to regrade retired questions.
- The global `onboarding_completed=true` browser flag reserves the automatic spotlight on first game entry. The explicit replay-guide menu still works.

## Photographs and the original PDFs

All 16 configured image paths resolve to bundled local files. [assets.json](./assets.json) records source URLs, download URLs, credits, licenses where published, dimensions, transformations and SHA-256 hashes. The UI displays linked credits. No stock-watermarked previews or enlarged low-resolution PDF screenshots are used.

| Use | Source and native detail |
| --- | --- |
| Reception panorama | Terrazzo / Wikimedia Commons, 3840 × 2161 |
| Central stair, initial and answer | Exact embedded illustrations from the supplied Reception PDF, page 2; 1448 × 1086; no generated replacement |
| Lamp / grape rebus | Local single-lamp and grape illustrations |
| Chandelier reveal | Genuine detail crop from the credited Reception Hall photograph |
| Việt Nam Quốc Tổ | Diego Delso / Wikimedia Commons, 3840 × 1875; exact same work pictured in the PDF |
| Inscription / seal / attendants | Detail crops from that same painting; not different works or generated lettering |
| Cabinet panorama, table and seating | Di tích Dinh Độc Lập, 2000 × 1277 |
| Ten microphones | Same Cabinet photograph, with ten numbered microphone-base annotations |

The inscription hotspot was adjusted to **x=67%, y=67%, width=9%, height=16%** for the full 3840 × 1875 painting. It covers the lettering on the scroll below/right of the king, not the raised pen. Hit testing uses the rendered image rectangle even when zoomed. Mobile quick choices use genuine matching crops, and do not name the correct inscription before solving.

The last panorama in the supplied Reception PDF is visually different from the repository’s established reception recognition reference. The implementation uses the verified Reception Hall image for the hub and keeps the Quốc Tổ painting as a separate artwork task, avoiding a misleading change to the recognition catalog. The supplied question/story wording is otherwise retained. The original staircase illustration and original answer arrow are preserved from the supplied PDF; no exact public web source was verified.

Regenerate local crops and annotation images with `node scripts/prepare-station-assets.mjs`. It reuses the existing credited learning photographs and fetches missing extra sources. It never upscales originals.

## Narration

The full supplied story paragraphs are always visible, in Vietnamese or their English translations. The proposed room MP3 paths do not currently exist. Playback checks availability and falls back to on-device Web Speech when a matching voice is installed, otherwise readable text. Pause, resume and replay controls are provided. Earlier room recordings are deliberately not reused because they narrate a different script. Nothing autoplays, and narration is stopped on close/language change.

## Verification

- Production build, TypeScript, and ESLint on changed modules.
- Automated tests cover all eight answer shapes, diacritics, hotspot bounds, the 10h/event-A conjunction, malformed requests, arbitrary piece order, recognition/order gates, wrong attempts, reload/resume, concurrent completion, migration, replay/history, idempotent lifetime XP, public answer-key separation and all local image hashes.
- Browser walkthrough: 1280 × 900 and 375 × 812; all eight minigames, wrong and correct answers, microphone/chandelier zoom, nested-dialog Escape, percent-based painting click, mobile cropped choices, clock dragging and hour buttons, reload after reveal, +150 XP per room, complete stamps, full transcripts and unlocking the next room. Camera-denied fallback was exercised; physical camera hardware was unavailable in the test browser.
- Revisited all four Cabinet cards and verified restored submitted control values without new XP. English room review, a deliberately failed image request, and missing-audio/missing-voice text fallback were also checked. Speech play/pause/resume/replay was exercised with a mocked device speech engine, not a physical speaker.
- Browser execution uses a separate temporary SQLite data directory, not the user’s existing progress.

## Reception UI revision

The Reception hub now uses the same photographic fragment-separation intro as the façade, with a replay/skip control and reduced-motion support. The capacity task pairs a room photograph with its estimate ruler. Location choices use the original PDF illustrations. Painting selection has a larger 48px crosshair (44px on mobile) and a more compact framed canvas. Reception-specific typography and layouts are scoped separately from Cabinet.
