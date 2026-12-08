"""Freeze v5 validation policy, evaluate once on fresh v5 test vs active v3, and promote winner."""
import argparse
from collections import Counter
import hashlib
from importlib.metadata import version
import json
import math
from pathlib import Path
import shutil

from palace_predictor import CHECKPOINTS, PalacePredictor, decide

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "datasets/palace"
WORK_PROJECT = ROOT / "output/yolo/palace-v5-work"
SPLIT_PATH = ROOT / "content/palace/vision-v5-split.json"
ACTIVE_CONFIG = ROOT / "content/palace/vision-model.json"
REPORT_PATH = ROOT / "content/palace/vision-v5-report.json"
PROMOTED_WEIGHTS = ROOT / "output/yolo/palace-v5/weights/best.pt"

SORTED_CHECKPOINTS = sorted(CHECKPOINTS)
ALL_CLASSES = sorted(CHECKPOINTS | {"other"})


def wilson_ci(k: int, n: int, z: float = 1.96) -> list[float] | None:
    """Compute 95% Wilson score confidence interval for binomial proportion k/n."""
    if n <= 0:
        return None
    p = k / n
    denom = 1.0 + z * z / n
    center = (p + z * z / (2 * n)) / denom
    half = z * math.sqrt((p * (1 - p) + z * z / (4 * n)) / n) / denom
    return [round(max(0.0, center - half), 4), round(min(1.0, center + half), 4)]


def summarize(rows: list[dict], policy: dict | None = None) -> dict:
    """Compute raw classification metrics, per-class precision/recall/F1, and policy metrics."""
    matrix = {a: {b: 0 for b in ALL_CLASSES} for a in ALL_CLASSES}
    for row in rows:
        matrix[row["expected"]][row["predicted"]] += 1

    per_class = {}
    for label in ALL_CLASSES:
        tp = matrix[label][label]
        support = sum(matrix[label].values())
        predicted = sum(matrix[a][label] for a in ALL_CLASSES)
        prec = tp / predicted if predicted else 0.0
        rec = tp / support if support else 0.0
        f1 = 2 * tp / (support + predicted) if (support + predicted) else 0.0
        per_class[label] = {
            "support": support,
            "predicted": predicted,
            "correct": tp,
            "precision": prec,
            "recall": rec,
            "f1": f1,
            "recall_ci95": wilson_ci(tp, support),
        }

    total = len(rows)
    correct = sum(r["predicted"] == r["expected"] for r in rows)
    balanced_accuracy = sum(per_class[c]["recall"] for c in ALL_CLASSES) / len(ALL_CLASSES)
    macro_f1 = sum(per_class[c]["f1"] for c in ALL_CLASSES) / len(ALL_CLASSES)

    cp_rows = [r for r in rows if r["expected"] != "other"]
    cp_correct = sum(r["predicted"] == r["expected"] for r in cp_rows)
    cp_mean_recall = sum(per_class[c]["recall"] for c in SORTED_CHECKPOINTS) / len(SORTED_CHECKPOINTS)

    result = {
        "count": total,
        "correct": correct,
        "accuracy": correct / total if total else 0.0,
        "accuracy_ci95": wilson_ci(correct, total),
        "balanced_accuracy": balanced_accuracy,
        "macro_f1": macro_f1,
        "checkpoint_count": len(cp_rows),
        "checkpoint_correct": cp_correct,
        "checkpoint_top1_accuracy": cp_correct / len(cp_rows) if cp_rows else 0.0,
        "checkpoint_mean_recall": cp_mean_recall,
        "bunker_precision": per_class["bunker"]["precision"],
        "bunker_recall": per_class["bunker"]["recall"],
        "per_class": per_class,
        "confusion_matrix": matrix,
    }

    if policy is not None:
        decisions = [(row, decide(row, policy)) for row in rows]
        accepted = [(row, ans) for row, ans in decisions if ans["status"] == "matched"]
        acc_correct = sum(ans["checkpointId"] == row["expected"] for row, ans in accepted)

        pos_rows = [r for r in rows if r["expected"] != "other"]
        pos_matched = sum(ans["checkpointId"] == row["expected"] for row, ans in decisions if row["expected"] != "other")

        bunker_rows = [r for r in rows if r["expected"] == "bunker"]
        bunker_matched = sum(ans["checkpointId"] == "bunker" for row, ans in decisions if row["expected"] == "bunker")

        other_rows = [r for r in rows if r["expected"] == "other"]
        other_false_accepts = sum(ans["status"] == "matched" for row, ans in decisions if row["expected"] == "other")

        corridor_rows = [r for r in other_rows if r.get("negative_subtype") == "basement_corridor"]
        corridor_false_accepts = sum(
            ans["status"] == "matched"
            for row, ans in decisions
            if row["expected"] == "other" and row.get("negative_subtype") == "basement_corridor"
        )
        lookalike_rows = [r for r in other_rows if r.get("negative_subtype") == "basement_lookalike"]
        lookalike_false_accepts = sum(
            ans["status"] == "matched"
            for row, ans in decisions
            if row["expected"] == "other" and row.get("negative_subtype") == "basement_lookalike"
        )

        result["rejection_policy"] = {
            "accepted": len(accepted),
            "accepted_correct": acc_correct,
            "accepted_wrong": len(accepted) - acc_correct,
            "rejected": total - len(accepted),
            "accepted_precision": acc_correct / len(accepted) if accepted else None,
            "accepted_precision_ci95": wilson_ci(acc_correct, len(accepted)) if accepted else None,
            "positive_count": len(pos_rows),
            "positive_matched": pos_matched,
            "positive_recall": pos_matched / len(pos_rows) if pos_rows else 0.0,
            "bunker_count": len(bunker_rows),
            "bunker_matched": bunker_matched,
            "bunker_recall": bunker_matched / len(bunker_rows) if bunker_rows else 0.0,
            "other_count": len(other_rows),
            "other_false_accepts": other_false_accepts,
            "other_false_accept_rate": other_false_accepts / len(other_rows) if other_rows else 0.0,
            "corridor_count": len(corridor_rows),
            "corridor_false_accepts": corridor_false_accepts,
            "lookalike_count": len(lookalike_rows),
            "lookalike_false_accepts": lookalike_false_accepts,
        }
    return result


def predict_split(predictor: PalacePredictor, records: list[dict]) -> list[dict]:
    """Run inference over a list of split-manifest records."""
    preds = []
    for rec in records:
        img_path = DATA / rec["local_path"]
        raw = predictor.inspect(img_path)
        preds.append({
            "id": rec["id"],
            "expected": rec["label"],
            "negative_subtype": rec.get("negative_subtype"),
            "connected_group": rec["connected_group"],
            **raw,
        })
    return preds


def cmd_freeze(run_name: str):
    """Select and freeze v5 rejection policy on validation split ONLY."""
    run_dir = WORK_PROJECT / run_name
    meta = json.loads((run_dir / "train-metadata.json").read_text(encoding="utf-8"))
    weights = ROOT / meta["best_weights"]
    split_doc = json.loads(SPLIT_PATH.read_text(encoding="utf-8"))
    if split_doc["fingerprint"] != meta.get("dataset_fingerprint"):
        raise ValueError(
            f"Split fingerprint mismatch during freeze: {split_doc['fingerprint']} != {meta.get('dataset_fingerprint')}"
        )
    val_records = [r for r in split_doc["records"] if r["split"] == "val"]

    base_policy = {
        "version": 5,
        "weights": weights.relative_to(ROOT).as_posix(),
        "model_sha256": meta["best_sha256"],
        "image_size": int(meta["image_size"]),
        "preprocessing": f"RGB; resize entire image {meta['image_size']}x{meta['image_size']}; float tensor [0,1]",
        "min_probability": 0.75,
        "min_margin": 0.20,
        "enabled_checkpoints": SORTED_CHECKPOINTS,
        "dataset_fingerprint": split_doc["fingerprint"],
        "intended_use": "Palace v5 recognition with conservative abstention. Confidence is not a calibrated probability.",
    }
    predictor = PalacePredictor(weights=weights, policy=base_policy)
    val_preds = predict_split(predictor, val_records)
    val_raw = summarize(val_preds)

    # Search threshold grid on validation: require 0 corridor false accepts and all-5 checkpoints enabled;
    # prefer 0 accepted errors first (else precision >= 0.95 & other FA <= 0.05), then maximize positive_matched
    # and bunker_matched, breaking ties by stricter threshold margin.
    candidates = []
    for prob in (0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.92, 0.95):
        for margin in (0.10, 0.15, 0.20, 0.30, 0.40, 0.50):
            cand = dict(base_policy, min_probability=prob, min_margin=margin)
            pol_stats = summarize(val_preds, cand)["rejection_policy"]
            enabled = sorted({
                r["expected"] for r in val_preds
                if r["expected"] != "other" and decide(r, cand)["checkpointId"] == r["expected"]
            })
            if len(enabled) != len(SORTED_CHECKPOINTS):
                continue
            if pol_stats["corridor_false_accepts"] != 0:
                continue
            prec = pol_stats["accepted_precision"] or 0.0
            if pol_stats["accepted_wrong"] == 0:
                candidates.append((1, pol_stats["bunker_matched"], pol_stats["positive_matched"], prob + margin, cand))
            elif prec >= 0.95 and pol_stats["other_false_accept_rate"] <= 0.05:
                candidates.append((0, pol_stats["bunker_matched"], pol_stats["positive_matched"], prob + margin, cand))

    if not candidates:
        print("Validation raw summary:", json.dumps(val_raw, indent=2))
        raise RuntimeError("No threshold satisfied validation precision, 0 corridor FA, and all-5-checkpoint coverage.")

    best_policy = max(candidates, key=lambda item: (item[0], item[1], item[2], item[3]))[4]
    best_policy["validation_support"] = dict(Counter(r["label"] for r in val_records))
    best_policy["policy_frozen_before_test"] = True
    val_summary = summarize(val_preds, best_policy)

    cand_path = run_dir / "candidate-policy.json"
    cand_path.write_text(json.dumps(best_policy, ensure_ascii=False, indent=2), encoding="utf-8")
    (run_dir / "validation-summary.json").write_text(
        json.dumps({"summary": val_summary, "predictions": val_preds}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print("Frozen candidate policy:", cand_path)
    print(json.dumps({"policy": best_policy, "validation": val_summary}, indent=2))


def check_release_gates(v5_fresh: dict, v3_fresh: dict, v5_reg_preds: list[dict], v5_reg_policy: dict) -> list[str]:
    """Return list of failed acceptance gates (empty if all pass)."""
    failures = []
    for metric in ("accuracy", "balanced_accuracy", "checkpoint_top1_accuracy", "checkpoint_mean_recall", "bunker_precision", "bunker_recall"):
        if not (v5_fresh[metric] > 0.85):
            failures.append(f"raw.{metric}={v5_fresh[metric]:.4f} <= 0.85")

    rp = v5_fresh["rejection_policy"]
    if not (rp["positive_recall"] > 0.85):
        failures.append(f"policy.positive_recall={rp['positive_recall']:.4f} <= 0.85")
    if not (rp["bunker_recall"] > 0.85):
        failures.append(f"policy.bunker_recall={rp['bunker_recall']:.4f} <= 0.85")
    if rp["accepted_precision"] is None or rp["accepted_precision"] < 0.95:
        failures.append(f"policy.accepted_precision={rp['accepted_precision']} < 0.95")
    if rp["corridor_false_accepts"] != 0:
        failures.append(f"policy.corridor_false_accepts={rp['corridor_false_accepts']} != 0")
    if rp["other_false_accept_rate"] > 0.05:
        failures.append(f"policy.other_false_accept_rate={rp['other_false_accept_rate']:.4f} > 0.05")

    v3_corr = v3_fresh["rejection_policy"]["corridor_false_accepts"]
    if rp["corridor_false_accepts"] > v3_corr or (v3_corr > 0 and rp["corridor_false_accepts"] >= v3_corr):
        failures.append(f"corridor_false_accepts not improved over v3 ({rp['corridor_false_accepts']} vs {v3_corr})")

    reg_by_id = {r["id"]: r for r in v5_reg_preds}
    if "web-baughman-25" not in reg_by_id:
        failures.append("regression web-baughman-25 missing from regression split")
    else:
        d25 = decide(reg_by_id["web-baughman-25"], v5_reg_policy)
        if d25["status"] != "unknown" or d25["checkpointId"] is not None:
            failures.append(f"regression web-baughman-25 matched {d25}")
    if "web-baughman-28" not in reg_by_id:
        failures.append("regression web-baughman-28 missing from regression split")
    else:
        d28 = decide(reg_by_id["web-baughman-28"], v5_reg_policy)
        if d28["checkpointId"] != "bunker":
            failures.append(f"regression web-baughman-28 failed: {d28}")
    return failures


def cmd_final(run_name: str, compare_active_v3: bool):
    """Evaluate frozen v5 and active v3 once on fresh test and regression sets."""
    if REPORT_PATH.exists():
        raise RuntimeError(f"Final report already exists at {REPORT_PATH}. Refuse to overwrite consumed holdout.")
    run_dir = WORK_PROJECT / run_name
    v5_policy = json.loads((run_dir / "candidate-policy.json").read_text(encoding="utf-8"))
    v5_val_summary = json.loads((run_dir / "validation-summary.json").read_text(encoding="utf-8"))["summary"]
    v5_predictor = PalacePredictor(weights=ROOT / v5_policy["weights"], policy=v5_policy)

    if not compare_active_v3:
        raise ValueError("Final evaluation requires --compare-active-v3")
    v3_policy = json.loads(ACTIVE_CONFIG.read_text(encoding="utf-8"))
    v3_predictor = PalacePredictor(weights=ROOT / v3_policy["weights"], policy=v3_policy)

    split_doc = json.loads(SPLIT_PATH.read_text(encoding="utf-8"))
    if split_doc["fingerprint"] != v5_policy.get("dataset_fingerprint"):
        raise ValueError(
            f"Split fingerprint mismatch during final eval: {split_doc['fingerprint']} != {v5_policy.get('dataset_fingerprint')}"
        )
    fresh_records = [r for r in split_doc["records"] if r["split"] == "test" and r.get("test_representative", True)]
    reg_records = [r for r in split_doc["records"] if r["split"] == "regression_v3_test"]

    v5_fresh_preds = predict_split(v5_predictor, fresh_records)
    v3_fresh_preds = predict_split(v3_predictor, fresh_records)
    v5_fresh = summarize(v5_fresh_preds, v5_policy)
    v3_fresh = summarize(v3_fresh_preds, v3_policy)

    v5_reg_preds = predict_split(v5_predictor, reg_records)
    v3_reg_preds = predict_split(v3_predictor, reg_records)
    v5_reg = summarize(v5_reg_preds, v5_policy)
    v3_reg = summarize(v3_reg_preds, v3_policy)

    paired_bunker = []
    for r5, r3 in zip(v5_fresh_preds, v3_fresh_preds):
        if r5["expected"] == "bunker" or r5["predicted"] == "bunker" or r3["predicted"] == "bunker":
            d5 = decide(r5, v5_policy)
            d3 = decide(r3, v3_policy)
            paired_bunker.append({
                "id": r5["id"],
                "expected": r5["expected"],
                "negative_subtype": r5.get("negative_subtype"),
                "v3_pred": r3["predicted"],
                "v3_conf": round(r3["confidence"], 4),
                "v3_decision": d3["checkpointId"],
                "v5_pred": r5["predicted"],
                "v5_conf": round(r5["confidence"], 4),
                "v5_decision": d5["checkpointId"],
            })

    failures = check_release_gates(v5_fresh, v3_fresh, v5_reg_preds, v5_policy)

    report = {
        "version": 5,
        "run_name": run_name,
        "gates_passed": len(failures) == 0,
        "gate_failures": failures,
        "model": v5_policy,
        "baseline_v3_model": v3_policy,
        "counts": split_doc["counts"],
        "source_group_counts": split_doc["source_group_counts"],
        "environment": {pkg: version(pkg) for pkg in ("torch", "torchvision", "ultralytics")},
        "validation": v5_val_summary,
        "fresh_test_v5": v5_fresh,
        "fresh_test_v3": v3_fresh,
        "regression_v5": v5_reg,
        "regression_v3": v3_reg,
        "paired_bunker_comparison": paired_bunker,
        "fresh_test_predictions_v5": v5_fresh_preds,
        "fresh_test_predictions_v3": v3_fresh_preds,
        "regression_predictions_v5": v5_reg_preds,
    }
    REPORT_PATH.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    (run_dir / "evaluation-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    print("=== V5 FRESH TEST ===", json.dumps({k: v5_fresh[k] for k in ("accuracy", "balanced_accuracy", "macro_f1", "checkpoint_top1_accuracy", "checkpoint_mean_recall", "bunker_precision", "bunker_recall", "rejection_policy")}, indent=2))
    print("=== V3 FRESH TEST ===", json.dumps({k: v3_fresh[k] for k in ("accuracy", "balanced_accuracy", "macro_f1", "checkpoint_top1_accuracy", "checkpoint_mean_recall", "bunker_precision", "bunker_recall", "rejection_policy")}, indent=2))
    print("=== GATE FAILURES ===", failures)
    if failures:
        raise SystemExit(1)


def cmd_promote(run_name: str):
    """Verify passed report & digests, promote weights to output/yolo/palace-v5, and update active config."""
    if not REPORT_PATH.exists():
        raise FileNotFoundError(f"Missing final report: {REPORT_PATH}")
    report = json.loads(REPORT_PATH.read_text(encoding="utf-8"))
    if not report.get("gates_passed") or report.get("run_name") != run_name:
        raise RuntimeError(f"Cannot promote {run_name}: gates_passed={report.get('gates_passed')}, failures={report.get('gate_failures')}")

    run_dir = WORK_PROJECT / run_name
    cand_policy = json.loads((run_dir / "candidate-policy.json").read_text(encoding="utf-8"))
    for key in (
        "version",
        "model_sha256",
        "image_size",
        "preprocessing",
        "min_probability",
        "min_margin",
        "enabled_checkpoints",
        "dataset_fingerprint",
    ):
        if cand_policy.get(key) != report["model"].get(key):
            raise ValueError(f"Policy field {key!r} mismatch between candidate policy and passed report")
    src_weights = ROOT / cand_policy["weights"]
    actual_sha = hashlib.sha256(src_weights.read_bytes()).hexdigest()
    if actual_sha != cand_policy["model_sha256"] or actual_sha != report["model"]["model_sha256"]:
        raise ValueError("Weight SHA-256 mismatch during promotion")

    PROMOTED_WEIGHTS.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src_weights, PROMOTED_WEIGHTS)
    promoted_sha = hashlib.sha256(PROMOTED_WEIGHTS.read_bytes()).hexdigest()
    if promoted_sha != actual_sha:
        raise ValueError("Copied weight SHA-256 mismatch")

    active = dict(cand_policy)
    active["weights"] = PROMOTED_WEIGHTS.relative_to(ROOT).as_posix()
    ACTIVE_CONFIG.write_text(json.dumps(active, ensure_ascii=False, indent=2), encoding="utf-8")

    PalacePredictor(ACTIVE_CONFIG, device="cpu")
    print("Promoted Palace v5 to:", PROMOTED_WEIGHTS, "sha256:", promoted_sha)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_freeze = sub.add_parser("freeze")
    p_freeze.add_argument("--run", required=True)

    p_final = sub.add_parser("final")
    p_final.add_argument("--run", required=True)
    p_final.add_argument("--compare-active-v3", action="store_true")

    p_promote = sub.add_parser("promote")
    p_promote.add_argument("--run", required=True)

    args = parser.parse_args()
    if args.cmd == "freeze":
        cmd_freeze(args.run)
    elif args.cmd == "final":
        cmd_final(args.run, args.compare_active_v3)
    elif args.cmd == "promote":
        cmd_promote(args.run)


if __name__ == "__main__":
    main()
