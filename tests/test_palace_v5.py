"""Tests for Palace v5 dataset audit, evaluation metrics, release gates, and cleanup."""
import hashlib
import importlib.util
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))


def load_module(name: str, rel_path: str):
    """Import hyphenated script modules cleanly without touching disk bytecode."""
    spec = importlib.util.spec_from_file_location(name, ROOT / rel_path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


prep_v5 = load_module("prepare_palace_v5", "scripts/prepare-palace-v5.py")
eval_v5 = load_module("evaluate_palace_v5", "scripts/evaluate-palace-v5.py")
pkg_v5 = load_module("package_palace_vision", "scripts/package-palace-vision.py")


class PalaceV5SplitAndMetricsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.split_doc = json.loads((ROOT / "content/palace/vision-v5-split.json").read_text(encoding="utf-8"))
        cls.report = json.loads((ROOT / "content/palace/vision-v5-report.json").read_text(encoding="utf-8"))
        cls.config = json.loads((ROOT / "content/palace/vision-model.json").read_text(encoding="utf-8"))

    def test_active_split_has_zero_leakage_and_meets_support_floors(self):
        rows = []
        for rec in self.split_doc["records"]:
            r = dict(rec)
            r["in_legacy_split"] = rec["split"] in ("train", "regression_v3_test")
            rows.append(r)
        prep_v5.audit_splits(rows, bundled_hashes=set())

        # Mutating a single connected_group into both train and test must fail audit
        broken = [dict(r) for r in rows]
        test_grp = next(r["connected_group"] for r in broken if r["split"] == "test")
        for r in broken:
            if r["split"] == "train":
                r["connected_group"] = test_grp
                break
        with self.assertRaisesRegex(AssertionError, "Cross-split connected group leakage"):
            prep_v5.audit_splits(broken, bundled_hashes=set())

    def test_metric_denominators_and_strict_above_85_gate(self):
        # Exactly 85% (17/20) must FAIL strict > 0.85 acceptance gate.
        rows = [
            {"id": f"b{i}", "expected": "bunker", "predicted": "bunker" if i < 17 else "other",
             "confidence": 0.95, "margin": 0.8, "quality_reasons": [], "negative_subtype": None}
            for i in range(20)
        ] + [
            {"id": f"c{i}", "expected": "cabinet", "predicted": "cabinet", "confidence": 0.95, "margin": 0.8, "quality_reasons": [], "negative_subtype": None}
            for i in range(10)
        ] + [
            {"id": f"f{i}", "expected": "facade", "predicted": "facade", "confidence": 0.95, "margin": 0.8, "quality_reasons": [], "negative_subtype": None}
            for i in range(10)
        ] + [
            {"id": f"r{i}", "expected": "reception", "predicted": "reception", "confidence": 0.95, "margin": 0.8, "quality_reasons": [], "negative_subtype": None}
            for i in range(10)
        ] + [
            {"id": f"t{i}", "expected": "rooftop", "predicted": "rooftop", "confidence": 0.95, "margin": 0.8, "quality_reasons": [], "negative_subtype": None}
            for i in range(10)
        ] + [
            {"id": f"o{i}", "expected": "other", "predicted": "other", "confidence": 0.95, "margin": 0.8, "quality_reasons": [], "negative_subtype": "basement_corridor" if i < 20 else "basement_lookalike"}
            for i in range(40)
        ]
        summary = eval_v5.summarize(rows, self.config)
        self.assertAlmostEqual(summary["bunker_recall"], 0.85, places=6)
        v3_dummy = {"rejection_policy": {"corridor_false_accepts": 0}}
        reg_pair = [
            {"id": "web-baughman-25", "predicted": "other", "confidence": 0.99, "margin": 0.9, "quality_reasons": []},
            {"id": "web-baughman-28", "predicted": "bunker", "confidence": 0.99, "margin": 0.9, "quality_reasons": []},
        ]
        failures = eval_v5.check_release_gates(summary, v3_dummy, reg_pair, self.config)
        self.assertTrue(any("raw.bunker_recall=0.8500 <= 0.85" in f for f in failures), failures)
        self.assertTrue(any("policy.bunker_recall=0.8500 <= 0.85" in f for f in failures), failures)

        missing_reg_failures = eval_v5.check_release_gates(summary, v3_dummy, [], self.config)
        self.assertTrue(any("web-baughman-25 missing" in f for f in missing_reg_failures), missing_reg_failures)
        self.assertTrue(any("web-baughman-28 missing" in f for f in missing_reg_failures), missing_reg_failures)

    def test_fresh_test_provenance_and_package_guardrails(self):
        fresh_reps = [r for r in self.split_doc["records"] if r["split"] == "test" and r.get("test_representative", True)]
        self.assertEqual(len(fresh_reps), 172)
        self.assertTrue(all(r.get("source_page") for r in fresh_reps))
        # Candidate packager refuses an unevaluated candidate run
        with self.assertRaises(FileNotFoundError):
            pkg_v5.resolve_release("nonexistent-candidate-run")

    def test_release_config_report_weights_and_cleanup_alignment(self):
        self.assertTrue(self.report["gates_passed"], self.report["gate_failures"])
        self.assertEqual(self.config["version"], 5)
        weights = ROOT / self.config["weights"]
        self.assertTrue(weights.exists())
        actual_sha = hashlib.sha256(weights.read_bytes()).hexdigest()
        self.assertEqual(actual_sha, self.config["model_sha256"])
        self.assertEqual(actual_sha, self.report["model"]["model_sha256"])
        self.assertTrue((ROOT / "output/yolo/palace-v5-demo.zip").exists())

        # Final report cannot be overwritten once written
        with self.assertRaisesRegex(RuntimeError, "already exists"):
            eval_v5.cmd_final(self.report["run_name"], compare_active_v3=True)

        # Verify obsolete v1-v4 models, junk files, and intermediate work dirs were removed
        obsolete = [
            ROOT / "output/yolo/palace-v3-web",
            ROOT / "output/yolo/palace-v3-demo.zip",
            ROOT / "output/yolo/palace-v4-work",
            ROOT / "output/yolo/palace-v5-work",
            ROOT / "datasets/palace/training-6a26da9efb8a",
            ROOT / "datasets/palace/training-bde7306a71aa",
            ROOT / "datasets/palace/v3-5cf69ca41022",
            ROOT / "datasets/palace/v3-dataset.json",
            ROOT / "datasets/palace/v4-77faa7545573",
            ROOT / "datasets/palace/v4-dataset.json",
            ROOT / "content/palace/VISION-V3.md",
            ROOT / "content/palace/vision-v3-report.json",
            ROOT / "content/palace/vision-v4-report.json",
            ROOT / "scripts/train-palace-v3.py",
            ROOT / "scripts/evaluate-palace-v3.py",
            ROOT / "scripts/prepare-palace-v3.py",
            ROOT / "scripts/train-palace-v4.py",
            ROOT / "scripts/evaluate-palace-v4.py",
            ROOT / "scripts/prepare-palace-v4.py",
        ]
        for path in obsolete:
            self.assertFalse(path.exists(), f"Obsolete path still exists: {path}")


if __name__ == "__main__":
    unittest.main()
