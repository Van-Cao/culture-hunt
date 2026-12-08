"""Package the frozen Palace v5 model and inference code without the training dataset."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
WORK_PROJECT = ROOT / "output/yolo/palace-v5-work"


def resolve_release(candidate_run: str | None) -> tuple[dict, Path, Path, Path]:
    """Resolve policy, weights, report path, and target ZIP path for candidate or promoted release."""
    if candidate_run:
        run_dir = WORK_PROJECT / candidate_run
        config = json.loads((run_dir / "candidate-policy.json").read_text(encoding="utf-8"))
        report_path = run_dir / "evaluation-report.json"
        if not report_path.exists():
            raise FileNotFoundError(f"Candidate run has no evaluation report yet: {report_path}")
        target = WORK_PROJECT / candidate_run / "palace-v5-demo.zip"
    else:
        config = json.loads((ROOT / "content/palace/vision-model.json").read_text(encoding="utf-8"))
        report_path = ROOT / "content/palace/vision-v5-report.json"
        target = ROOT / "output/yolo/palace-v5-demo.zip"

    report = json.loads(report_path.read_text(encoding="utf-8"))
    if not report.get("gates_passed"):
        raise ValueError(f"Refusing to package release with gates_passed={report.get('gates_passed')}")
    for key in ("version", "model_sha256", "image_size", "min_probability", "min_margin", "enabled_checkpoints", "dataset_fingerprint"):
        if config.get(key) != report.get("model", {}).get(key):
            raise ValueError(f"Release policy field {key!r} does not match evaluated report")

    weights = ROOT / config["weights"]
    if not weights.exists():
        raise FileNotFoundError(f"Missing model weights: {weights}")
    actual_sha = hashlib.sha256(weights.read_bytes()).hexdigest()
    if actual_sha != config["model_sha256"]:
        raise ValueError(f"Model/policy checksum mismatch: {actual_sha} != {config['model_sha256']}")
    return config, weights, report_path, target


def build_readme(config: dict, report: dict) -> str:
    """Render release-accurate README.md from the evaluated report."""
    ft = report.get("fresh_test_v5") or {}
    pol = ft.get("rejection_policy") or {}
    acc = ft.get("accuracy", 0.0)
    b_acc = ft.get("balanced_accuracy", 0.0)
    bunk_r = ft.get("bunker_recall", 0.0)
    bunk_p = ft.get("bunker_precision", 0.0)
    pos_r = pol.get("positive_recall", 0.0)
    prec = pol.get("accepted_precision") or 0.0
    corr_fa = pol.get("corridor_false_accepts", "N/A")
    return f"""# Culture Hunt Palace v{config.get("version", 5)} — local demo inference

Requires Python 3.11+. CPU is supported; NVIDIA GPU is optional.

1. Extract this ZIP.
2. Install: `python -m pip install -r requirements.txt`
3. Run: `python scripts/palace_predictor.py path/to/photo.jpg --cpu`

The result is `matched` + `checkpointId` or `unknown` + `null` `checkpointId`.
Keep the model (`models/palace-v5.pt`) and its checksum-bound configuration (`content/palace/vision-model.json`) together.

This package is inference code, not an HTTP server or Vercel deployment.
For a Python API, initialize `PalacePredictor` once and call `predict(photo_bytes)`.
Continue checking game state and expected checkpoint on the server.

## Measured Fresh-Test Summary (n={ft.get("count", 0)})
- Image size: {config.get("image_size")}x{config.get("image_size")} RGB full-frame
- Thresholds: min_probability={config.get("min_probability")}, min_margin={config.get("min_margin")}
- Raw 6-class accuracy: {acc:.2%} (balanced: {b_acc:.2%})
- Raw bunker precision / recall: {bunk_p:.2%} / {bunk_r:.2%}
- Deployed policy positive recall: {pos_r:.2%}, precision: {prec:.2%}, corridor false accepts: {corr_fa}

See `report.json` and `MODEL-CARD.md` for full counts, uncertainty intervals, and limitations.
"""


def verify_extracted_zip(zip_path: Path, expected_image_size: int):
    """Extract ZIP into an isolated temp directory and run standalone CPU inference checks."""
    with tempfile.TemporaryDirectory(prefix="palace_zip_verify_") as tmp:
        tmp_dir = Path(tmp)
        with zipfile.ZipFile(zip_path, "r") as archive:
            archive.extractall(tmp_dir)
        # Verify bundled config image_size & checksum inside extracted directory
        ext_cfg = json.loads((tmp_dir / "content/palace/vision-model.json").read_text(encoding="utf-8"))
        if ext_cfg["image_size"] != expected_image_size:
            raise AssertionError(f"Extracted config image_size mismatch: {ext_cfg['image_size']} != {expected_image_size}")

        smoke_img = ROOT / "public/images/palace/bunker.webp"
        proc = subprocess.run(
            [sys.executable, str(tmp_dir / "scripts/palace_predictor.py"), str(smoke_img), "--cpu"],
            cwd=str(tmp_dir),
            capture_output=True,
            text=True,
            check=True,
        )
        out = json.loads(proc.stdout.strip())
        if out.get("checkpointId") != "bunker" or out.get("status") != "matched":
            raise AssertionError(f"Extracted ZIP smoke prediction failed on bunker.webp: {out}")

        # Verify non-square image bytes and flat rejection via standalone import
        code = """
import json
from io import BytesIO
from pathlib import Path
from PIL import Image
import sys
sys.path.insert(0, 'scripts')
from palace_predictor import PalacePredictor

pred = PalacePredictor(Path('content/palace/vision-model.json'), device='cpu')
assert pred.image_size == %d
buf = BytesIO()
Image.new('RGB', (320, 180), 'black').save(buf, format='PNG')
flat = pred.predict(buf.getvalue())
assert flat['status'] == 'unknown' and flat['checkpointId'] is None, flat
with open(r'%s', 'rb') as fh:
    b_res = pred.predict(fh.read())
assert b_res['checkpointId'] == 'bunker', b_res
print('EXTRACTED_ZIP_OK')
""" % (expected_image_size, str(smoke_img))
        proc2 = subprocess.run(
            [sys.executable, "-c", code],
            cwd=str(tmp_dir),
            capture_output=True,
            text=True,
            check=True,
        )
        if "EXTRACTED_ZIP_OK" not in proc2.stdout:
            raise AssertionError(f"Standalone verification unexpected output: {proc2.stdout}")
    print("Verified extracted standalone ZIP on CPU:", zip_path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--candidate", help="Candidate run name under output/yolo/palace-v5-work/")
    parser.add_argument("--verify-extracted", action="store_true", help="Extract ZIP to temp dir and verify standalone CPU inference")
    args = parser.parse_args()

    config, weights, report_path, target = resolve_release(args.candidate)
    if not report_path.exists():
        raise FileNotFoundError(f"Missing evaluation report: {report_path}")
    report = json.loads(report_path.read_text(encoding="utf-8"))

    packaged_config = dict(config)
    packaged_config["weights"] = "models/palace-v5.pt"

    target.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(target, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        archive.write(weights, "models/palace-v5.pt")
        archive.writestr("content/palace/vision-model.json", json.dumps(packaged_config, ensure_ascii=False, indent=2))
        archive.write(ROOT / "scripts/palace_predictor.py", "scripts/palace_predictor.py")
        archive.write(ROOT / "scripts/requirements-vision-inference.txt", "requirements.txt")
        archive.write(report_path, "report.json")
        model_card = ROOT / "content/palace/VISION-V5.md"
        if model_card.exists():
            archive.write(model_card, "MODEL-CARD.md")
        else:
            archive.writestr("MODEL-CARD.md", build_readme(packaged_config, report))
        archive.writestr("README.md", build_readme(packaged_config, report))

    print("Created:", target, "bytes:", target.stat().st_size)
    if args.verify_extracted:
        verify_extracted_zip(target, int(packaged_config["image_size"]))


if __name__ == "__main__":
    main()
