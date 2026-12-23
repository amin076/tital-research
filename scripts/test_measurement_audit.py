import itertools
import json
import unittest
from fractions import Fraction

from measurement_audit import objectives, quantities


def row(location, value, **edits):
    item = dict(subject="array-a", metric="length", cohort="sim", horizon="run-1",
                source="synthetic", version="v1", location=location, unit="cells",
                precision="exact", scale="one", value=value)
    return {**item, **edits}


def trial(first="108", second="48", **overrides):
    terms = [dict(name="density", value=first, minimum=">", target="100",
                  precision="exact", weight="0.5"),
             dict(name="count", value=second, minimum=">=", target="50",
                  precision="exact", weight="0.5")]
    args = dict(source="sim", version="v1", location="panel", reported="0.90", terms=terms)
    return objectives(**{**args, **overrides})


class Measurements(unittest.TestCase):
    def test_order_of_magnitude_without_fabricated_tolerance(self):
        a = row("table", "7", scale="billion", precision="approximate")
        b = row("body", "7", scale="million")
        x = quantities(a, b)
        self.assertEqual((x["ratio"], x["status"]), ("1000", "NEED_PRECISION"))
        a["precision"] = "nearest"
        y = quantities(a, b)
        self.assertEqual(y["status"], "RECONCILE")
        self.assertEqual(x["observations"][0]["precision"], "approximate")
        c = dict(b, location="table", version="v2")
        self.assertEqual(quantities(a, c)["status"], "RECONCILE")
        self.assertEqual(quantities(b, c)["status"], "NOT_RULED_OUT")
        self.assertEqual(json.loads(json.dumps(y)), y)

    def test_scope_and_provenance(self):
        a, b = row("body", "6"), row("cell", "5")
        for k in ("subject", "metric", "unit", "cohort", "horizon"):
            v = quantities(a, dict(b, **{k:"other"}))
            self.assertEqual(v["different"], [k])
            self.assertNotIn("ratio", v)
        for bad in [a, dict(b, version=""), dict(b, scale="B"), dict(b, value="1e9")]:
            with self.assertRaises(ValueError):
                quantities(a, bad)
        self.assertIsNone(quantities(a, dict(b, value="0"))["ratio"])
        self.assertEqual(quantities(a, dict(b, value=None))["status"], "MISSING")

    def test_touching_signed_and_large(self):
        a, b = row("left", "-1.0", precision="nearest"), row("right", "-950", precision="exact")
        self.assertEqual(quantities(dict(a, scale="thousand"), b)["status"], "NOT_RULED_OUT")
        self.assertEqual(quantities(row("a", "9007199254740993"),
                                    row("b", "9007199254740992"))["status"], "RECONCILE")

    def test_high_score_does_not_rescue_a_failed_gate(self):
        x = trial()
        self.assertEqual(x["possible"], ["51/50"] * 2)
        self.assertEqual(x["arithmetic"], "RECONCILE")
        self.assertFalse(x["allMet"])
        self.assertEqual(x["criteria"], {"count":"FAILED", "density":"MET"})
        self.assertEqual(trial(reported="1.02")["arithmetic"], "NOT_RULED_OUT")
        self.assertFalse(trial(reported="1.02")["allMet"])

    def test_restart_and_uncertainty(self):
        terms = json.loads(json.dumps(trial(second=None)))["terms"]
        self.assertEqual(trial(terms=terms)["criteria"]["count"], "UNKNOWN")
        with self.assertRaises(ValueError):
            trial(terms=terms, version=None)
        terms[1].update(value="50", precision="nearest")
        self.assertFalse(trial(terms=terms)["allMet"])
        terms[0]["weight"], terms[1]["weight"] = "1", "0"
        self.assertFalse(trial(terms=terms)["allMet"])
        with self.assertRaises(ValueError):
            trial(terms=terms + terms)

    def test_exact_boundary_grid(self):
        for a, b in itertools.product(range(91, 110), range(41, 60)):
            x = trial(str(a), str(b), reported="1.0")
            self.assertEqual(x["allMet"], a > 100 and b >= 50)
            self.assertEqual(x["arithmetic"] == "NOT_RULED_OUT",
                             190 <= a + 2*b <= 210)
            self.assertEqual(Fraction(x["possible"][0]), Fraction(a+2*b, 200))
            self.assertEqual(x["scientificStatus"], "UNVERIFIED")
