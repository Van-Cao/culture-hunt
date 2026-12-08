"""Verify hash-bound visual label decisions against local manifests and detect near-duplicates."""
import hashlib
import json
from collections import Counter
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "datasets/palace"
LABELS_PATH = ROOT / "content/palace/vision-v5-labels.json"


def dhash_hex(image_path: Path) -> str:
    """Compute 64-bit difference hash hex string for an image."""
    with Image.open(image_path) as image:
        gray = image.convert("L").resize((9, 8))
        pixels = list(gray.tobytes())
        bits = [pixels[y * 9 + x] > pixels[y * 9 + x + 1] for y in range(8) for x in range(8)]
        return format(sum(int(bit) << i for i, bit in enumerate(bits)), "016x")


def main():
    doc = json.loads(LABELS_PATH.read_text(encoding="utf-8"))
    decisions = doc["decisions"]
    rows = []
    seen_pixels = {}

    for name in ("download-manifest.json", "official-manifest.json", "web-manifest.json", "community-manifest.json"):
        path = DATA / name
        if not path.exists():
            continue
        for row in json.loads(path.read_text(encoding="utf-8")):
            if not row.get("local_path"):
                continue
            dec = decisions.get(row["id"])
            if not dec or dec["review_status"] != "visually_reviewed":
                continue
            img_path = DATA / row["local_path"]
            actual_sha = hashlib.sha256(img_path.read_bytes()).hexdigest()
            if dec.get("file_sha256") and dec["file_sha256"] != actual_sha:
                raise ValueError(f"File SHA-256 mismatch for {row['id']}")
            row = dict(row)
            row["label"] = dec["label"]
            row["negative_subtype"] = dec.get("negative_subtype")
            row["review_status"] = dec["review_status"]
            row["dhash"] = dhash_hex(img_path)
            if not row.get("pixel_sha256"):
                with Image.open(img_path) as im:
                    row["pixel_sha256"] = hashlib.sha256(im.convert("RGB").tobytes()).hexdigest()
            if row["pixel_sha256"] in seen_pixels:
                row["duplicate_of"] = seen_pixels[row["pixel_sha256"]]
            else:
                seen_pixels[row["pixel_sha256"]] = row["id"]
            rows.append(row)

    pairs = []
    for i, a in enumerate(rows):
        for b in rows[i + 1:]:
            dist = (int(a["dhash"], 16) ^ int(b["dhash"], 16)).bit_count()
            if dist <= 5:
                pairs.append({"a": a["id"], "b": b["id"], "distance": dist})

    out = {
        "records": rows,
        "near_duplicate_pairs": pairs,
        "note": "Hash-bound v5 image review. Connect duplicate pairs before splitting.",
    }
    (DATA / "reviewed-manifest.json").write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Reviewed non-tour images:", len(rows), dict(Counter(r["label"] for r in rows)))
    print("Near-duplicate pairs (dHash<=5):", len(pairs))


if __name__ == "__main__":
    main()
