// Screenshots of the normally rendered public tour; no direct tile downloads.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const packageIndex = process.argv.indexOf('--playwright-package');
const { chromium } = require(packageIndex >= 0 ? path.resolve(process.argv[packageIndex + 1]) : 'playwright');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'datasets/palace');
const folder = path.join(out, 'candidates/tour-screenshots');
const source = 'https://thamquanvr360.dinhdoclap.gov.vn/';
const manifestPath = path.join(out, 'tour-screenshot-manifest.json');

function classifySceneSuggestion(scene) {
  if (scene.includes('phong_khanh_tiet')) return 'reception';
  if (scene.includes('phong_noi_cac')) return 'cabinet';
  if (/mat_tien_dinh|phia_truoc_dinh|cong_chinh/.test(scene)) return 'facade';
  if (
    /^scene_05_/.test(scene) ||
    /^scene_06_/.test(scene) ||
    /^scene_03_phong_tap_ban_/.test(scene) ||
    /^scene_02_phong_an_ninh_quoc_gia_/.test(scene) ||
    /^scene_01_dai_yen_\(1\)$/.test(scene) ||
    /^scene_02_phong_tiep_khach_tong_thong_\(1\)$/.test(scene) ||
    /^scene_03_phong_giai_tri_\(1\)$/.test(scene) ||
    /^scene_01_sanh_lau_1_/.test(scene) ||
    /^scene_02_sanh_tang_2_/.test(scene) ||
    /^scene_02_tang_tret_/.test(scene)
  ) {
    return 'other';
  }
  return null;
}

(async () => {
  fs.mkdirSync(folder, { recursive: true });
  const existing = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, 'utf-8'))
    : [];
  const records = [...existing];
  const existingIds = new Set(existing.map((r) => r.id));

  let executablePath;
  const msPlaywright = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  if (fs.existsSync(msPlaywright)) {
    const dirs = fs.readdirSync(msPlaywright).filter((d) => d.startsWith('chromium-')).sort().reverse();
    for (const dir of dirs) {
      const candidate = path.join(msPlaywright, dir, 'chrome-win64', 'chrome.exe');
      if (fs.existsSync(candidate)) {
        executablePath = candidate;
        break;
      }
    }
  }
  const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  try {
    await page.goto(source, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(8000);
    const frame = page.frames().find((f) => f.url().includes('sanpham.starglobal3d.vn/smart-heritage-3d/dinh-doc-lap/'));
    if (!frame) throw new Error('Official tour frame not found');

    const sceneNames = await frame.evaluate(() => {
      const pano = document.getElementById('panorama');
      if (typeof pano?.get !== 'function') throw new Error('Tour not ready');
      const seen = new Set();
      const names = [];
      for (let i = 0; i < pano.get('scene.count'); i++) {
        const scene = pano.get(`scene[${i}].name`);
        if (scene && !seen.has(scene)) {
          seen.add(scene);
          names.push(scene);
        }
      }
      return names;
    });

    const targets = sceneNames
      .map((scene) => ({ scene, suggested_label: classifySceneSuggestion(scene) }))
      .filter((t) => t.suggested_label !== null);

    let capturedNew = 0;
    for (const target of targets) {
      const slug = target.scene.replace(/^scene_/, '').replace(/[()]/g, '');
      const neededOffsets = [-25, 0, 25].map((offset, index) => ({
        offset,
        index,
        id: `tour-${slug}-${index}`,
      })).filter((v) => {
        const outPath = path.join(folder, `${v.id}.png`);
        return !(existingIds.has(v.id) && fs.existsSync(outPath));
      });

      if (neededOffsets.length === 0) continue;

      await frame.evaluate((scene) => {
        const pano = document.getElementById('panorama');
        pano.set('autorotate.enabled', false);
        pano.call(`loadscene("${scene}", null, MERGE, BLEND(0));`);
      }, target.scene);
      await frame.waitForFunction(
        (scene) => document.getElementById('panorama').get('xml.scene') === scene,
        target.scene,
        { timeout: 20000 },
      );
      await page.waitForTimeout(2200);
      const initial = await frame.evaluate(() => {
        const pano = document.getElementById('panorama');
        pano.set('autorotate.enabled', false);
        return { h: pano.get('view.hlookat'), v: pano.get('view.vlookat') };
      });

      for (const viewSpec of neededOffsets) {
        const camera = {
          h: initial.h + viewSpec.offset,
          v: Math.max(-10, Math.min(20, initial.v)),
          fov: 90,
        };
        await frame.evaluate((view) => {
          const pano = document.getElementById('panorama');
          pano.call(`lookat(${view.h},${view.v},${view.fov});`);
        }, camera);
        await page.waitForTimeout(700);
        const file = path.join(folder, `${viewSpec.id}.png`);
        const pixels = await page.screenshot({ path: file, clip: { x: 80, y: 80, width: 1280, height: 640 } });
        if (pixels.length < 25_000) {
          fs.unlinkSync(file);
          console.warn('Skipped blank/tiny screenshot:', viewSpec.id, pixels.length);
          continue;
        }
        const sha = crypto.createHash('sha256').update(pixels).digest('hex');
        if (!existingIds.has(viewSpec.id)) {
          records.push({
            id: viewSpec.id,
            ...target,
            camera,
            source_page: source,
            viewer_url: frame.url(),
            local_path: path.relative(out, file).replaceAll('\\', '/'),
            file_sha256: sha,
            panorama_group: target.scene,
            split_group: 'official-tour-session',
            review_status: 'pending',
            label: null,
            rights_status: 'reuse_license_not_verified',
            author: 'Official Independence Palace tour / StarGlobal 3D',
            license: null,
            transformations: 'Browser screenshot of central viewport at 1280x640; no generated content',
            intended_split: 'train',
            captured_at: new Date().toISOString(),
          });
          existingIds.add(viewSpec.id);
        }
        capturedNew += 1;
        fs.writeFileSync(manifestPath, JSON.stringify(records, null, 2));
      }
      console.log(target.scene, target.suggested_label, 'captured');
    }
    console.log('Total manifest records:', records.length, 'New captures:', capturedNew);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
