"""Audit the closed experiment using stored bytes only. Never execute a study arm."""
import json
import unittest
from collections import Counter
from fractions import Fraction
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile

LEDGER = Path(__file__).resolve().parents[1] / "evaluation/scientific-results/round7"


def digest(data):
    return sha256(data).hexdigest()


def record(name):
    return json.loads((LEDGER / name).read_bytes())


class RoundSevenRecord(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.archive = ZipFile(LEDGER / "round7-evidence.zip")
        cls.addClassCleanup(cls.archive.close)
        cls.freeze = record("freeze.json")
        cls.decision = cls.read("decision.json")
        cls.numeric = cls.read("response-results.json")

    @classmethod
    def read(cls, name):
        return json.loads(cls.archive.read(name))

    def test_record_is_bound_to_one_freeze(self):
        names = self.archive.namelist()
        self.assertEqual(len(names), len(set(names)))
        manifest = self.read("SHA256.json")
        self.assertEqual(set(names), set(manifest) | {"SHA256.json"})
        for name, checksum in manifest.items():
            self.assertEqual(digest(self.archive.read(name)), checksum, name)
        self.assertEqual(record("attempt.json")["freezeSHA256"],
                         digest((LEDGER / "freeze.json").read_bytes()))
        self.assertEqual(self.freeze, self.decision["identities"]["freeze"])
        for field, name in [("authorCommitment", "commitment.json"),
                            ("protocol", "round7-pre-registration.json"),
                            ("functionalReceipt", "functional.json")]:
            self.assertEqual(digest((LEDGER / name).read_bytes()), self.freeze[field + "SHA256"])
        for field, name in [("retrieval", "holdout.json"),
                            ("behavior", "engine-behavior-holdout.json"),
                            ("response", "response-holdout.json")]:
            self.assertEqual(manifest[name], self.freeze[field + "DatasetSHA256"])
        status = record("status.json")
        self.assertEqual(status, self.read("status.json"))
        self.assertEqual(record("audit.json"), self.read("audit.json"))
        self.assertEqual(status["decisionSHA256"], manifest["decision.json"])
        self.assertEqual(status["responseResultsSHA256"], manifest["response-results.json"])
        plan = record("round7-pre-registration.json")
        prior = record("../round6/round6-pre-registration.json")
        for k in ("thresholds", "budgets", "newHoldout", "behaviorDimensions", "baseCommit"):
            self.assertEqual(plan[k], prior[k], k)
        self.assertEqual(plan["additionalScriptHashes"], self.freeze["additionalScriptHashes"])

    def test_all_gates_and_failures_remain_visible(self):
        gates = self.decision["gates"]
        previous = record("../round6/decision-summary.json")["gates"]
        self.assertEqual(len(gates), 77)
        self.assertCountEqual([g["name"] for g in gates], [g["name"] for g in previous])
        self.assertEqual(gates, record("decision-summary.json")["gates"])
        failed = [g["name"] for g in gates if not g["passed"]]
        self.assertEqual(failed, record("audit.json")["failedGates"])
        for outcome in (self.decision["passed"], record("status.json")["passed"],
                        record("audit.json")["decisionPassed"]):
            self.assertIs(outcome, not failed)
        checks = self.read("behavior/summary.json")["results"]
        expected = self.read("engine-behavior-holdout.json")["scenarios"]
        self.assertEqual(len(expected), 18)
        self.assertCountEqual([(s["id"], k) for s in expected for k in ("json", "sqlite")],
                              [(x["id"], x["storage"]) for x in checks])
        self.assertCountEqual([(x["id"], x["storage"]) for x in checks if not x["passed"]],
                              [(f["id"], f["storage"]) for f in record("audit.json")["behaviorFailures"]])

    def test_binding_to_fresh_author_and_same_registered_thresholds(self):
        a = record("commitment.json")
        self.assertTrue(a["separateAuthor"] and a["freshContext"])
        self.assertEqual(a["round"], 7)
        self.assertEqual(a, self.read("commitment.json"))
        for key, dataset in (("numeric", "response"), ("behavior", "behavior"), ("retrieval", "retrieval")):
            self.assertEqual(a[key]["sha256"], self.freeze[dataset+"DatasetSHA256"])
        for file, expected in self.freeze["additionalScriptHashes"].items():
            self.assertEqual(digest(self.archive.read("verification/"+file)), expected)
        plan = record("round7-pre-registration.json")
        self.assertEqual(plan["candidateCommit"], self.freeze["candidateCommit"])
        self.assertEqual(plan["separatePredictionStudy"]["fitTolerance"], 1e-8)
        for k in ("absoluteTolerance", "additionalGate", "unseenInputs", "fitInputs", "knownReference", "comparator"):
            self.assertEqual(plan["separatePredictionStudy"][k],
                             record("../round6/round6-pre-registration.json")["separatePredictionStudy"][k])
        for arm in ("candidate", "baseline"):
            for row in self.read(arm+"/scores.json")["rows"]:
                receipt = self.read(arm+"/raw/"+row["id"]+".json")
                if row["completed"]:
                    self.assertEqual(receipt.get("evidencePolicy"), "document-v2" if arm=="candidate" else None)
        self.assertFalse(record("readiness-after.json")["releaseAuthorized"])

    def test_every_question_used_blind_input_in_both_arms(self):
        data = self.read("holdout.json")["cases"]
        blind = self.read("blind.json")["cases"]
        self.assertEqual(len(data), 72)
        self.assertEqual(len(blind), len(data))
        for b, case in zip(blind, data):
            self.assertEqual(set(b) - {"conditions"}, {"id", "question", "sources"})
            self.assertEqual(b["id"], case["id"])
            self.assertEqual(b["question"], case["question"])
            self.assertEqual(b.get("conditions"), case.get("conditions"))
            self.assertEqual(b["sources"], [{k: s[k] for k in ("id", "url", "title", "publishDate", "content")}
                                           for s in case["sources"]])
        for arm in ("baseline", "candidate"):
            scores = self.read(arm + "/scores.json")
            self.assertEqual(scores["receipt"]["fixtureInputSHA256"], digest(self.archive.read("blind.json")))
            self.assertEqual(scores["receipt"]["repositorySourceSHA256"], self.freeze[arm + "SourceSHA256"])
            self.assertEqual([r["id"] for r in scores["rows"]], [r["id"] for r in data])
            self.assertCountEqual([p for p in self.archive.namelist() if p.startswith(arm + "/raw/")],
                                  [arm + "/raw/" + r["id"] + ".json" for r in data])

    def test_locked_rivals_and_linear_control_against_each_target(self):
        lock = self.read("prediction-lock.json")
        for field, name in [("fit", "fit.json"), ("predictions", "forecasts.json")]:
            self.assertEqual(lock[field + "SHA256"], digest(self.archive.read(name)))
        self.assertEqual(self.numeric["frozenPredictionsSHA256"], lock["predictionsSHA256"])
        self.assertEqual(self.numeric["evaluationInputSHA256"], self.freeze["responseDatasetSHA256"])
        profiles = self.read("response-holdout.json")["cases"]
        fits, forecasts = self.read("fit.json"), self.read("forecasts.json")
        results = self.numeric["cases"]
        self.assertEqual([len(x) for x in (profiles, fits, forecasts, results)], [48] * 4)
        self.assertEqual(sorted(Counter(c["family"] for c in profiles).values()), [4] * 12)
        tolerance = Fraction(1, 100)
        successes = outside = controls = 0
        for p, fit, row, outcome in zip(profiles, fits, forecasts, results):
            self.assertEqual(p["id"], outcome["id"])
            self.assertEqual(fit, [p["values"][k] for k in (0, 2, 3)])
            self.assertEqual(p["inputs"], [0.5, 1, 1.5, 2.5, 0.75, 2, 3.25])
            a, ref, b, c, *truth = [Fraction(str(v)) for v in p["values"]]
            self.assertEqual(ref, 1)
            control = [(a + ref) / 2, (b + c) / 2, c + 3 * (c - b) / 4]
            self.assertEqual(len(outcome["checks"]), 3)
            for i, check in enumerate(outcome["checks"]):
                predictions = [Fraction(str(m["forecast"][i])) for m in row["predictions"]]
                ok = bool(predictions) and all(abs(y - truth[i]) <= tolerance for y in predictions)
                linear = abs(control[i] - truth[i]) <= tolerance
                self.assertIs(check["simultaneous"], ok)
                self.assertIs(check["linearPass"], linear)
                successes += ok
                controls += linear
                outside += ok and i == 2
        self.assertEqual(self.numeric["totals"]["allAgree"], successes)
        self.assertEqual(self.numeric["byTarget"]["3.25"]["allAgree"], outside)
        self.assertEqual(self.numeric["totals"]["linear"], controls)
        passed = successes >= 130 and outside >= 44 and successes >= controls
        for outcome in (self.numeric["passed"], record("status.json")["numericPassed"],
                        record("audit.json")["numericPassed"]):
            self.assertIs(outcome, passed)


if __name__ == "__main__":
    unittest.main()
