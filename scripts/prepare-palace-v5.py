"""Freeze source-disjoint Palace v5 train/val/test/regression splits and materialize train+val."""
import argparse
from collections import Counter, defaultdict
import hashlib
import json
from pathlib import Path
import re
import shutil

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "datasets/palace"
LABELS_PATH = ROOT / "content/palace/vision-v5-labels.json"
SPLIT_PATH = ROOT / "content/palace/vision-v5-split.json"
POINTER_PATH = DATA / "v5-dataset.json"

CHECKPOINTS = ("bunker", "cabinet", "facade", "reception", "rooftop")
ALL_CLASSES = (*CHECKPOINTS, "other")
BUNDLED_REFS = {
    "ref-facade": ROOT / "public/images/palace-exterior.webp",
    "ref-reception": ROOT / "public/images/palace/reception.webp",
    "ref-cabinet": ROOT / "public/images/palace/cabinet.webp",
    "ref-rooftop": ROOT / "public/images/palace/rooftop.webp",
    "ref-bunker": ROOT / "public/images/palace/bunker.webp",
}

V3_LEGACY_MANIFESTS = (
    DATA / "training-6a26da9efb8a/split-manifest.json",
    DATA / "training-bde7306a71aa/split-manifest.json",
    DATA / "v3-5cf69ca41022/split-manifest.json",
)
V4_SPLIT_PATH = ROOT / "content/palace/vision-v4-split.json"


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def hashes(path: Path) -> tuple[str, int, int]:
    """Compute decoded RGB pixel SHA-256, 64-bit dHash, and 64-bit DCT pHash."""
    with Image.open(path) as image:
        rgb = image.convert("RGB")
        gray = rgb.convert("L")
        pixels = list(gray.resize((9, 8)).tobytes())
        dhash = sum(int(pixels[y * 9 + x] > pixels[y * 9 + x + 1]) << (y * 8 + x) for y in range(8) for x in range(8))
        low = cv2.dct(np.asarray(gray.resize((32, 32)), dtype=np.float32))[:8, :8].flatten()
        phash = sum(int(value > np.median(low[1:])) << i for i, value in enumerate(low))
        sha = hashlib.sha256(str(rgb.size).encode() + rgb.tobytes()).hexdigest()
        return sha, dhash, phash


def normalize_author(record: dict) -> str | None:
    """Normalize photographer names across Wikimedia Commons, Flickr, and Openverse."""
    author = (record.get("author") or "").strip().lower()
    if not author or any(
        author.startswith(p) for p in ("see official", "see original", "official", "dinh doc lap", "adventure oclock")
    ):
        return None
    slug = re.sub(r"[^a-z0-9]+", "", author)
    if not slug:
        return None
    if slug in ("peterkelly", "happicampergeo"):
        return "author-flickr-37366098n00"
    for prefix, canonical in (
        ("claudioelucia", "author-claudioelucia"),
        ("andreaschaffer", "author-andreaschaffer"),
        ("jorgelscar", "author-jorgelascar"),
        ("jorgelascar", "author-jorgelascar"),
        ("terrazzo", "author-terrazzo"),
        ("lawrencemurray", "author-lawrencemurray"),
        ("indiiorglawrence", "author-lawrencemurray"),
        ("dennisgjarvis", "author-dennisjarvis"),
        ("dennisjarvis", "author-dennisjarvis"),
        ("adamjones", "author-adamjones"),
        ("jimealy", "author-jamehealy"),
        ("jamehealy", "author-jamehealy"),
        ("claygilliland", "author-claygilliland"),
        ("diegodelso", "author-diegodelso"),
        ("garytodd", "author-garytodd"),
        ("kietbull", "author-kietbull"),
        ("oxfordblues84", "author-oxfordblues84"),
        ("stewie1980", "author-stewie1980"),
        ("outtolunch", "author-outtolunch"),
        ("andykaye", "author-andykaye"),
        ("kentmacelwee", "author-kentmacelwee"),
        ("debarkabanik", "author-debarkabanik"),
        ("dbanik", "author-debarkabanik"),
        ("giannipavone", "author-giannipavone"),
        ("agpavone", "author-giannipavone"),
        ("djksaunders", "author-djksaunders"),
        ("laughingmonkey", "author-djksaunders"),
        ("chrissmith300", "author-chrissmith300"),
        ("davidomalley", "author-davidomalley"),
        ("neilnoland", "author-neilnoland"),
        ("uncinarynin", "author-uncinarynin"),
        ("nat4eben", "author-nat4eben"),
        ("balongreyjoy", "author-balongreyjoy"),
        ("rgasman", "author-rgasman"),
        ("jjjttt", "author-jjjttt"),
        ("lnewman333", "author-lnewman333"),
        ("edschonsett", "author-edschonsett"),
        ("matthewsmartin", "author-matthewsmartin"),
        ("mcmartins", "author-matthewsmartin"),
        ("amyadoyzie", "author-amyadoyzie"),
        ("aaa", "author-amyadoyzie"),
        ("veeds", "author-veeds"),
        ("halkoutsa", "author-halkoutsa"),
        ("havercuse", "author-havercuse"),
        ("jystewart", "author-jystewart"),
    ):
        if slug.startswith(prefix):
            return canonical
    return "author-" + slug


def allocate_fresh_groups(groups_info: dict[str, dict]) -> dict[str, str]:
    """Deterministically assign brand-new unseen groups (never in v1..v4) to val, test, or train."""
    fresh_ids = sorted(gid for gid, info in groups_info.items() if info["kind"] == "fresh")
    assignment: dict[str, str] = {}

    def group_slice_counts(gid: str) -> Counter:
        return groups_info[gid]["distinct_counts"]

    def split_totals(split: str) -> tuple[Counter, dict[str, int]]:
        counts: Counter = Counter()
        grp_counts: dict[str, int] = defaultdict(int)
        for gid, sp in assignment.items():
            if sp != split:
                continue
            c = group_slice_counts(gid)
            counts.update(c)
            for k, v in c.items():
                if v > 0:
                    grp_counts[k] += 1
        return counts, grp_counts

    # Step 1: Select fresh validation groups (zero overlap with v1..v4) satisfying:
    # >=5 bunker (>=2 groups), >=10 basement hard negatives (>=2 corridor groups & >=2 lookalike groups),
    # plus healthy support across all checkpoints, without starving fresh test floors.
    val_targets = {
        "bunker": (6, 2),
        "basement_corridor": (6, 2),
        "basement_lookalike": (12, 3),
        "reception": (5, 2),
        "cabinet": (5, 2),
        "rooftop": (7, 2),
        "facade": (7, 2),
    }

    for slice_name, (min_cnt, min_grps) in val_targets.items():
        while True:
            cur, grps = split_totals("val")
            if cur[slice_name] >= min_cnt and grps[slice_name] >= min_grps:
                break
            candidates = [
                gid for gid in fresh_ids
                if gid not in assignment and group_slice_counts(gid)[slice_name] > 0
            ]
            if not candidates:
                raise RuntimeError(f"Insufficient fresh groups for val slice {slice_name}: have {cur[slice_name]} / {grps[slice_name]}")

            def val_score(gid: str):
                c = group_slice_counts(gid)
                bunker_over = 100 if (slice_name != "bunker" and c["bunker"] > 0) else 0
                rec_over = 25 if (slice_name != "reception" and c["reception"] > 2) else 0
                # For bunker in val: prefer multi-bunker fresh group (like lnewman333 with ~4 views + corridors) or small footprint
                multi_bonus = -c["bunker"] if slice_name == "bunker" else 0
                return (bunker_over + rec_over, multi_bonus, c["total"], gid)

            pick = min(candidates, key=val_score)
            assignment[pick] = "val"

    # Step 2: Select fresh test groups to satisfy all release floors:
    # >=10 facade, >=10 reception, >=10 cabinet, >=10 rooftop, >=20 bunker,
    # >=40 other (>=20 basement_corridor, >=10 basement_lookalike), >=3 independent groups per slice.
    test_targets = [
        ("bunker", 20, 3),
        ("reception", 14, 3),
        ("cabinet", 12, 3),
        ("rooftop", 18, 3),
        ("facade", 15, 3),
        ("basement_corridor", 24, 3),
        ("basement_lookalike", 24, 3),
        ("other", 70, 3),
    ]
    for slice_name, min_cnt, min_grps in test_targets:
        while True:
            cur, grps = split_totals("test")
            if cur[slice_name] >= min_cnt and grps[slice_name] >= min_grps:
                break
            candidates = [
                gid for gid in fresh_ids
                if gid not in assignment and group_slice_counts(gid)[slice_name] > 0
            ]
            if not candidates:
                raise RuntimeError(f"Insufficient fresh groups for test slice {slice_name}: have {cur[slice_name]} / {grps[slice_name]}")

            def test_score(gid: str):
                c = group_slice_counts(gid)
                return (-c[slice_name], -sum(c[k] > 0 for k in ("reception", "cabinet", "bunker", "basement_corridor")), c["total"], gid)

            pick = min(candidates, key=test_score)
            assignment[pick] = "test"

    # Step 3: Remaining fresh groups go to train
    for gid in fresh_ids:
        if gid not in assignment:
            assignment[gid] = "train"
    return assignment


def audit_splits(rows: list[dict], bundled_hashes: set[str]):
    """Enforce all v5 split integrity, zero-leakage, and release-gate support floors."""
    by_split: dict[str, list[dict]] = defaultdict(list)
    for row in rows:
        by_split[row["split"]].append(row)

    groups_per_split = {sp: {r["connected_group"] for r in items} for sp, items in by_split.items()}
    splits = list(groups_per_split)
    for i, s1 in enumerate(splits):
        for s2 in splits[i + 1:]:
            overlap = groups_per_split[s1] & groups_per_split[s2]
            if overlap:
                raise AssertionError(f"Cross-split connected group leakage between {s1} and {s2}: {overlap}")

    for holdout in ("val", "test"):
        for r in by_split[holdout]:
            if r["id"].startswith("tour-") or r["split_group"] == "official-tour-session":
                raise AssertionError(f"Tour leakage in {holdout}: {r['id']}")
            if r["pixel_sha256"] in bundled_hashes:
                raise AssertionError(f"Bundled reference leakage in {holdout}: {r['id']}")
            if r["in_legacy_split"]:
                raise AssertionError(f"Historical v1..v4 split leakage in {holdout}: {r['id']}")

    test_reps = [r for r in by_split["test"] if r.get("test_representative", True)]
    if len(test_reps) < 100:
        raise AssertionError(f"Fresh test support < 100: {len(test_reps)}")
    test_counts = Counter(r["label"] for r in test_reps)
    for cp, floor in (("facade", 10), ("reception", 10), ("cabinet", 10), ("rooftop", 10), ("bunker", 20), ("other", 40)):
        if test_counts[cp] < floor:
            raise AssertionError(f"Fresh test {cp} count {test_counts[cp]} < {floor}")
    test_corridors = [r for r in test_reps if r["label"] == "other" and r.get("negative_subtype") == "basement_corridor"]
    test_lookalikes = [r for r in test_reps if r["label"] == "other" and r.get("negative_subtype") == "basement_lookalike"]
    if len(test_corridors) < 20:
        raise AssertionError(f"Fresh test basement_corridor {len(test_corridors)} < 20")
    if len(test_lookalikes) < 10:
        raise AssertionError(f"Fresh test basement_lookalike {len(test_lookalikes)} < 10")
    for cp in CHECKPOINTS:
        grps = {r["connected_group"] for r in test_reps if r["label"] == cp}
        if len(grps) < 3:
            raise AssertionError(f"Fresh test {cp} spans only {len(grps)} groups (<3)")
    for name, subset in (("basement_corridor", test_corridors), ("basement_lookalike", test_lookalikes)):
        grps = {r["connected_group"] for r in subset}
        if len(grps) < 3:
            raise AssertionError(f"Fresh test {name} spans only {len(grps)} groups (<3)")

    val_rows = by_split["val"]
    val_counts = Counter(r["label"] for r in val_rows)
    if set(val_counts) != set(ALL_CLASSES):
        raise AssertionError(f"Validation missing classes: {set(ALL_CLASSES) - set(val_counts)}")
    val_bunker = [r for r in val_rows if r["label"] == "bunker"]
    if len(val_bunker) < 5 or len({r["connected_group"] for r in val_bunker}) < 2:
        raise AssertionError(f"Validation bunker support insufficient: {len(val_bunker)}")
    val_corr = [r for r in val_rows if r["label"] == "other" and r.get("negative_subtype") == "basement_corridor"]
    val_look = [r for r in val_rows if r["label"] == "other" and r.get("negative_subtype") == "basement_lookalike"]
    if len(val_corr) + len(val_look) < 10:
        raise AssertionError(f"Validation basement hard negatives < 10: {len(val_corr) + len(val_look)}")
    if len({r["connected_group"] for r in val_corr}) < 2 or len({r["connected_group"] for r in val_look}) < 2:
        raise AssertionError("Validation basement negative slices must span >= 2 groups each")

    train_counts = Counter(r["label"] for r in by_split["train"])
    if set(train_counts) != set(ALL_CLASSES):
        raise AssertionError(f"Train missing classes: {set(ALL_CLASSES) - set(train_counts)}")
    if train_counts["bunker"] < 25:
        raise AssertionError(f"Train bunker count too low: {train_counts['bunker']}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--audit-and-freeze", action="store_true", help="Audit, freeze split inventory, and materialize train+val")
    parser.add_argument("--dry-run", action="store_true", help="Audit and print split counts without writing files")
    args = parser.parse_args()

    labels_doc = read_json(LABELS_PATH)
    decisions = labels_doc["decisions"]

    # Load v1..v3 regression test IDs + ALL consumed IDs across v1..v4 (falling back to frozen v5 split if pruned)
    hist_test_ids: set[str] = set()
    all_consumed_ids: set[str] = set()
    if all(p.exists() for p in V3_LEGACY_MANIFESTS) and V4_SPLIT_PATH.exists():
        for mpath in V3_LEGACY_MANIFESTS:
            man = read_json(mpath)
            for rec in man.get("records", []):
                all_consumed_ids.add(rec["id"])
                if rec["split"] == "test":
                    hist_test_ids.add(rec["id"])
        v4_split = read_json(V4_SPLIT_PATH)
        for rec in v4_split.get("records", []):
            all_consumed_ids.add(rec["id"])
            if rec["split"] == "regression_v3_test":
                hist_test_ids.add(rec["id"])
    elif SPLIT_PATH.exists():
        v5_prev = read_json(SPLIT_PATH)
        for rec in v5_prev.get("records", []):
            if rec["split"] == "regression_v3_test":
                hist_test_ids.add(rec["id"])
                all_consumed_ids.add(rec["id"])
            elif rec["split"] == "train":
                all_consumed_ids.add(rec["id"])
    else:
        raise FileNotFoundError("Missing both legacy v1-v4 manifests and existing vision-v5-split.json")

    # Load all candidate manifests
    rows: list[dict] = []
    manifest_ids: set[str] = set()
    for mname in (
        "download-manifest.json",
        "official-manifest.json",
        "web-manifest.json",
        "community-manifest.json",
        "tour-screenshot-manifest.json",
    ):
        mpath = DATA / mname
        if not mpath.exists():
            continue
        for rec in read_json(mpath):
            cid = rec["id"]
            if cid in manifest_ids or not rec.get("local_path"):
                continue
            manifest_ids.add(cid)
            dec = decisions.get(cid)
            if not dec or dec["review_status"] != "visually_reviewed":
                continue
            fpath = DATA / rec["local_path"]
            if not fpath.exists():
                raise FileNotFoundError(f"Reviewed image missing on disk: {fpath}")
            fsha = hashlib.sha256(fpath.read_bytes()).hexdigest()
            if dec.get("file_sha256") and dec["file_sha256"] != fsha:
                raise ValueError(f"Digest mismatch for {cid}: expected {dec['file_sha256']}, got {fsha}")
            row = dict(rec)
            if cid.startswith("commons-"):
                row["split_group"] = "commons-author-" + hashlib.sha256((row.get("author") or cid).encode()).hexdigest()[:16]
            row["label"] = dec["label"]
            row["negative_subtype"] = dec.get("negative_subtype")
            row["file_sha256"] = fsha
            sha, dhash, phash = hashes(fpath)
            row["pixel_sha256"] = sha
            row["dhash"] = f"{dhash:016x}"
            row["phash"] = f"{phash:016x}"
            row["in_legacy_split"] = cid in all_consumed_ids
            rows.append(row)

    missing_reviewed = [cid for cid, dec in decisions.items() if dec["review_status"] == "visually_reviewed" and cid not in {r["id"] for r in rows}]
    if missing_reviewed:
        raise ValueError(f"Reviewed labels missing local files: {missing_reviewed[:10]}")

    bundled_info = {}
    bundled_hashes = set()
    for ref_id, ref_path in BUNDLED_REFS.items():
        if not ref_path.exists():
            raise FileNotFoundError(f"Bundled reference missing: {ref_path}")
        sha, dhash, phash = hashes(ref_path)
        bundled_info[ref_id] = {"pixel_sha256": sha, "dhash": f"{dhash:016x}", "phash": f"{phash:016x}", "label": ref_id.removeprefix("ref-")}
        bundled_hashes.add(sha)

    parent = {r["id"]: r["id"] for r in rows}

    def find(x: str) -> str:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a: str, b: str):
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[rb] = ra

    by_sg: dict[str, list[str]] = defaultdict(list)
    by_auth: dict[str, list[str]] = defaultdict(list)
    by_pix: dict[str, list[str]] = defaultdict(list)
    for r in rows:
        by_sg[r["split_group"]].append(r["id"])
        na = normalize_author(r)
        if na:
            by_auth[na].append(r["id"])
        by_pix[r["pixel_sha256"]].append(r["id"])

    for bucket in list(by_sg.values()) + list(by_auth.values()) + list(by_pix.values()):
        for cid in bucket[1:]:
            union(bucket[0], cid)

    near_dup_links = []
    for i, a in enumerate(rows):
        for b in rows[i + 1:]:
            hd = (int(a["dhash"], 16) ^ int(b["dhash"], 16)).bit_count()
            hp = (int(a["phash"], 16) ^ int(b["phash"], 16)).bit_count()
            if a["pixel_sha256"] == b["pixel_sha256"] or (hd <= 5 and hp <= 7):
                if a["label"] != b["label"]:
                    raise ValueError(f"Conflicting labels on near-duplicate pair: {a['id']} ({a['label']}) vs {b['id']} ({b['label']}) [hd={hd}, hp={hp}]")
                union(a["id"], b["id"])
                near_dup_links.append({"a": a["id"], "b": b["id"], "dhash_distance": hd, "phash_distance": hp, "exact_pixel": a["pixel_sha256"] == b["pixel_sha256"]})

    ref_linked_ids: set[str] = set()
    for r in rows:
        for ref_id, rinfo in bundled_info.items():
            hd = (int(r["dhash"], 16) ^ int(rinfo["dhash"], 16)).bit_count()
            hp = (int(r["phash"], 16) ^ int(rinfo["phash"], 16)).bit_count()
            if r["pixel_sha256"] == rinfo["pixel_sha256"] or (hd <= 5 and hp <= 7):
                if r["label"] != rinfo["label"]:
                    raise ValueError(f"Bundled ref conflict: {r['id']} ({r['label']}) matches {ref_id}")
                ref_linked_ids.add(r["id"])

    groups_map: dict[str, list[dict]] = defaultdict(list)
    for r in rows:
        r["connected_group"] = find(r["id"])
        groups_map[r["connected_group"]].append(r)

    for gid, items in sorted(groups_map.items()):
        items.sort(key=lambda x: x["id"])
        fam_parent = {x["id"]: x["id"] for x in items}

        def ffind(x: str) -> str:
            while fam_parent[x] != x:
                fam_parent[x] = fam_parent[fam_parent[x]]
                x = fam_parent[x]
            return x

        for i, a in enumerate(items):
            for b in items[i + 1:]:
                hd = (int(a["dhash"], 16) ^ int(b["dhash"], 16)).bit_count()
                hp = (int(a["phash"], 16) ^ int(b["phash"], 16)).bit_count()
                if a["pixel_sha256"] == b["pixel_sha256"] or (hd <= 5 and hp <= 7):
                    ra, rb = ffind(a["id"]), ffind(b["id"])
                    if ra != rb:
                        fam_parent[rb] = ra
        seen_fam_roots: set[str] = set()
        for item in items:
            froot = ffind(item["id"])
            item["duplicate_family"] = f"{gid}:{froot}"
            if froot not in seen_fam_roots:
                item["test_representative"] = True
                seen_fam_roots.add(froot)
            else:
                item["test_representative"] = False

    groups_info: dict[str, dict] = {}
    for gid, items in groups_map.items():
        g_ids = {x["id"] for x in items}
        has_tour = any(x["id"].startswith("tour-") or x["split_group"] == "official-tour-session" for x in items)
        has_ref = bool(g_ids & ref_linked_ids)
        if g_ids & hist_test_ids:
            kind = "regression_v3_test"
        elif (g_ids & all_consumed_ids) or has_tour or has_ref:
            kind = "hist_train"
        else:
            kind = "fresh"

        reps = [x for x in items if x["test_representative"]]
        dc: Counter = Counter()
        for x in reps:
            dc[x["label"]] += 1
            dc["total"] += 1
            if x["label"] == "other" and x.get("negative_subtype") in ("basement_corridor", "basement_lookalike"):
                dc[x["negative_subtype"]] += 1
        groups_info[gid] = {"kind": kind, "distinct_counts": dc}

    fresh_pool = Counter()
    for gid, info in groups_info.items():
        if info["kind"] == "fresh":
            fresh_pool.update(info["distinct_counts"])
    print("Fresh pool distinct reps before split:", dict(fresh_pool))

    fresh_assignment = allocate_fresh_groups(groups_info)

    deduped_rows: list[dict] = []
    seen_pix_in_split: dict[tuple[str, str], str] = {}
    for r in sorted(rows, key=lambda x: x["id"]):
        gid = r["connected_group"]
        kind = groups_info[gid]["kind"]
        if kind == "regression_v3_test":
            split = "regression_v3_test"
        elif kind == "hist_train":
            split = "train"
        else:
            split = fresh_assignment[gid]
        r["split"] = split
        key = (split, r["pixel_sha256"])
        if split in ("train", "val") and key in seen_pix_in_split:
            continue
        seen_pix_in_split[key] = r["id"]
        deduped_rows.append(r)

    audit_splits(deduped_rows, bundled_hashes)

    fingerprint = hashlib.sha256(
        json.dumps([(r["id"], r["pixel_sha256"], r["split"], r["label"]) for r in deduped_rows]).encode()
    ).hexdigest()[:12]
    folder = DATA / f"v5-{fingerprint}"

    counts = {
        sp: dict(Counter(r["label"] for r in deduped_rows if r["split"] == sp))
        for sp in ("train", "val", "test", "regression_v3_test")
    }
    test_rep_counts = dict(Counter(r["label"] for r in deduped_rows if r["split"] == "test" and r["test_representative"]))

    if args.dry_run:
        print("DRY RUN OK | Fingerprint:", fingerprint)
        print("Counts:", counts)
        print("Test distinct reps:", test_rep_counts)
        return

    if not args.audit_and_freeze:
        parser.error("Specify --audit-and-freeze or --dry-run")

    if folder.exists():
        shutil.rmtree(folder)
    for r in deduped_rows:
        if r["split"] not in ("train", "val"):
            continue
        src = DATA / r["local_path"]
        suffix = src.suffix.lower() or ".jpg"
        dst = folder / r["split"] / r["label"] / f"{r['id']}{suffix}"
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)
        r["materialized_path"] = dst.relative_to(ROOT).as_posix()

    exclusions = {cid: dec for cid, dec in decisions.items() if dec["review_status"] != "visually_reviewed"}
    split_doc = {
        "version": 5,
        "fingerprint": fingerprint,
        "counts": counts,
        "fresh_test_representative_counts": test_rep_counts,
        "fresh_test_subtypes": dict(
            Counter(r.get("negative_subtype") for r in deduped_rows if r["split"] == "test" and r["test_representative"] and r["label"] == "other")
        ),
        "val_subtypes": dict(
            Counter(r.get("negative_subtype") for r in deduped_rows if r["split"] == "val" and r["label"] == "other")
        ),
        "train_subtypes": dict(
            Counter(r.get("negative_subtype") for r in deduped_rows if r["split"] == "train" and r["label"] == "other")
        ),
        "source_group_counts": {
            sp: len({r["connected_group"] for r in deduped_rows if r["split"] == sp})
            for sp in ("train", "val", "test", "regression_v3_test")
        },
        "near_duplicate_links": near_dup_links,
        "bundled_reference_links": sorted(ref_linked_ids),
        "exclusions": exclusions,
        "acceptance_criteria": {
            "raw_metrics_gt": 0.85,
            "policy_positive_recall_gt": 0.85,
            "policy_bunker_recall_gt": 0.85,
            "policy_precision_gte": 0.95,
            "policy_other_false_accept_rate_lte": 0.05,
            "policy_corridor_false_accepts": 0,
        },
        "records": [
            {
                "id": r["id"],
                "label": r["label"],
                "negative_subtype": r.get("negative_subtype"),
                "split": r["split"],
                "local_path": r["local_path"],
                "split_group": r["split_group"],
                "connected_group": r["connected_group"],
                "duplicate_family": r["duplicate_family"],
                "test_representative": r["test_representative"],
                "file_sha256": r["file_sha256"],
                "pixel_sha256": r["pixel_sha256"],
                "source_page": r.get("source_page") or r.get("source_url"),
                "source_url": r.get("source_url"),
                "author": r.get("author"),
                "rights_status": r.get("rights_status"),
            }
            for r in deduped_rows
        ],
    }

    SPLIT_PATH.write_text(json.dumps(split_doc, ensure_ascii=False, indent=2), encoding="utf-8")
    (folder / "split-manifest.json").write_text(json.dumps(split_doc, ensure_ascii=False, indent=2), encoding="utf-8")
    POINTER_PATH.write_text(
        json.dumps({"folder": folder.relative_to(ROOT).as_posix(), "fingerprint": fingerprint}, indent=2),
        encoding="utf-8",
    )

    print("Frozen Palace v5 dataset:", folder)
    print("Fingerprint:", fingerprint)
    print("Counts:", counts)
    print("Fresh test distinct reps:", test_rep_counts)
    print("Fresh test subtypes:", split_doc["fresh_test_subtypes"])
    print("Val subtypes:", split_doc["val_subtypes"])
    print("Train subtypes:", split_doc["train_subtypes"])
    print("Connected group counts:", split_doc["source_group_counts"])
    print("Near-duplicate links:", len(near_dup_links))


if __name__ == "__main__":
    main()
