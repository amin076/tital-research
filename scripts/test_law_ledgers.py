"""Reconcile the committed synthetic development runs without generating new evaluation data."""
import hashlib
import json
from pathlib import Path
import runpy
import unittest

ROOT = Path(__file__).resolve().parents[1]
base = runpy.run_path(str(ROOT / "scripts/law-development.py"))


def digest(name):
    return hashlib.sha256((ROOT / "scripts" / name).read_bytes()).hexdigest()


def load(name):
    return json.loads((ROOT / "docs" / ("law-" + name + ".json")).read_text())


class LawLedgers(unittest.TestCase):
    def test_paired_inputs_and_all_misses_retained(self):
        control, first, segmented, design, active = map(load, ["control", "first", "results", "design", "active"])
        self.assertEqual(control["scriptSHA256"], digest("law-development.py"))
        self.assertEqual(control["workerSHA256"], digest("law-worker.mjs"))
        self.assertEqual(design["designScriptSHA256"], digest("law-design.py"))
        self.assertEqual(active["scriptSHA256"], digest("law-active.py"))
        self.assertEqual(active["workerSHA256"], digest("law-active.mjs"))
        for report in [control, first, segmented, design, active]:
            self.assertEqual(report["answersSHA256"], control["answersSHA256"])
            self.assertEqual(report["target"], 0.9)
            self.assertEqual(report["tolerancePerReference"], 0.00001)
        for report in [first, segmented]:
            for key in ["inputsSHA256", "workerSHA256", "scriptSHA256"]:
                self.assertEqual(report[key], control[key])
        self.assertEqual(design["originalInputsSHA256"], control["inputsSHA256"])
        self.assertEqual(active["originalInputsSHA256"], design["inputsSHA256"])
        self.assertEqual(active["reproducedFiveReadingSHA256"], design["arms"][-1]["predictionsSHA256"])
        self.assertFalse(control["goals"]["all"])
        self.assertFalse(design["arms"][-1]["goals"]["extrapolation"])
        for report in [control, first, segmented, *design["arms"], active]:
            self.assertEqual(len(report["failures"]), 288-report["groups"]["all"]["correct"])
            self.assertEqual(len({tuple(r[:3]) for r in report["failures"]}), len(report["failures"]))
            for group, n in [("all", 288), ("interpolation", 144), ("extrapolation", 144)]:
                row = report["groups"][group]
                self.assertEqual(row["total"], n)
                self.assertEqual(row["correct"]+row["wrong"]+row["abstained"], n)
                self.assertEqual(row["accuracy"], row["correct"]/n)
                self.assertEqual(report["goals"][group], row["accuracy"] >= control["target"])

    def test_active_trace_rescores_against_original_targets_and_budget(self):
        report = load("active")
        original = base["material"]()
        self.assertEqual(len(report["trace"]), len(original))
        misses = []
        for (family, profile, case, truth), row in zip(original, report["trace"]):
            self.assertEqual((row["family"], row["profile"]), (family, profile))
            self.assertEqual(len(row["forecasts"]), 4)
            self.assertEqual(row["cost"], 5 + (row["x"] is not None))
            self.assertNotIn(row["x"], case["levels"])
            if row["x"] is not None:
                self.assertLess(case["levels"][7], row["x"])
                self.assertGreater(case["levels"][8], row["x"])
            for k, (value, target) in enumerate(zip(row["forecasts"], truth)):
                if value is None or abs(value-target) > case["tolerance"]:
                    misses.append([family, profile, k, row["status"], row["surviving"], value, target])
        self.assertEqual(misses, report["failures"])
        self.assertEqual(sum(row["cost"] for row in report["trace"]), report["totalCost"])
        self.assertEqual(report["totalCost"], 5*len(original)+report["additionalReadings"])
        self.assertTrue(all(report["goals"].values()))
        self.assertEqual(report["regressions"], [])
