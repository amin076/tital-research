"""Check the arithmetic of committed development records independently of Node.
These are repeated, exposed specimens. This test cannot establish validity.
"""
import json
import unittest
from pathlib import Path

docs = Path(__file__).resolve().parents[1] / "docs"


def read(name):
    return json.loads((docs / name).read_text(encoding="utf-8"))


def failures(report):
    rows = {}
    for regime, method, seed, idx, names in report["failures"]:
        key = (regime, method, seed, idx)
        if key in rows:
            raise ValueError("Duplicate specimen")
        rows[key] = set(names.split("+"))
    return rows


class StudyLedgers(unittest.TestCase):
    def test_all_control_decisions_and_costs(self):
        control = read("study-development.json")
        current = read("study-adaptive.json")
        for key in ("induction", "protocol", "fit", "stepsPerTrial", "probes", "methods", "pairs"):
            self.assertEqual(control[key], current[key])
        old, new = failures(control), failures(current)
        policies = set(control["policies"])
        self.assertEqual(old, {k: v & policies for k, v in new.items() if v & policies})
        self.assertEqual(set(current["policies"]), policies | {"adaptive"})
        missing = {}
        for regime, arms in current["totals"].items():
            rows = {(regime, m, seed, idx) for m in current["methods"]
                    for seed in range(1 if regime == "nominal" else 10) for idx in range(10)}
            self.assertEqual(set(arms), set(current["policies"]))
            for arm, stats in arms.items():
                if arm in policies:
                    self.assertEqual(stats, control["totals"][regime][arm])
                self.assertEqual(stats["trials"], len(rows))
                self.assertEqual(stats["cost"], 5 * len(rows))
                misses = {r for r in rows if arm in new.get(r, set())}
                hits = misses if regime == "nominal" else rows - misses
                self.assertEqual(len(hits), stats["conflicts"])
                self.assertEqual(sum(r[3] < 5 for r in hits), stats["early"])
                self.assertEqual(sum(r[3] >= 5 for r in hits), stats["late"])
                self.assertEqual(len(rows), len(hits) + stats["single"] + stats["ambiguous"])
                for key in misses:
                    missing.setdefault(key, set()).add(arm)
            a = {r for r in rows if "feedback" in new.get(r, set())}
            b = {r for r in rows if "adaptive" in new.get(r, set())}
            if regime != "nominal":
                a, b = rows - a, rows - b
            self.assertEqual(current["adaptation"]["pairs"][regime], {
                "both": len(a & b), "neither": len(rows - a - b),
                "feedbackOnly": len(a - b), "adaptiveOnly": len(b - a)})
        self.assertEqual(missing, new)
        for label, left, right in (("lost", "adaptive", "feedback"), ("gained", "feedback", "adaptive")):
            expected = [k for k, v in missing.items() if left in v and right not in v]
            self.assertCountEqual(expected, map(tuple, current["adaptation"][label]))

    def test_retention_including_rejected_experiment(self):
        report = read("detail-development.json")
        last = report["specific"]
        for version in ("initialBroadReplacementRejected", "intermediateIntroductionOnly", "specific"):
            result = report[version]
            for k in ("inputs", "archived", "documents", "bounded", "controlChars"):
                self.assertEqual(result[k], last[k])
            self.assertEqual(result["baselineDifferences"], 0)
            n = result["bounded"] + result["additional"] - result["lost"]
            self.assertEqual(result["specific"], n)
            self.assertEqual(288 - n, len(set(map(tuple, result["missing"]))))
        self.assertGreater(report["initialBroadReplacementRejected"]["lost"], 0)
        self.assertFalse(any(change["dropped"] for change in last["changed"]))
        self.assertEqual(last["bridgeStress"]["base"], last["bridgeStress"]["preview"])
        stress = report["stress"]
        self.assertEqual(stress["complete"], [sum(column) for column in zip(*stress["cases"].values())])
