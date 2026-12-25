"""Cross-check the local decimal reader using Python's standard library."""
import json
import subprocess
import unittest
from decimal import Decimal, localcontext
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = """
import {readFileSync} from 'node:fs';
import {quantity} from './src/director/quantity.mjs';
const cases=JSON.parse(readFileSync(0,'utf8'));
process.stdout.write(JSON.stringify(cases.map(args=>quantity(...args))));
"""


class DocumentQuantities(unittest.TestCase):
    def test_exact_value_and_scaled_error(self):
        dimensions = [
            ("voltage", "mV", "V", -3), ("length", "µm", "m", -6),
            ("latency", "ns", "s", -9), ("mass", "mg", "kg", -6),
            ("frequency", "MHz", "Hz", 6), ("current", "µA", "A", -6),
            ("pressure", "mPa", "Pa", -3), ("pressure", "MPa", "Pa", 6),
            ("energy", "kJ", "J", 3), ("temperature", "°C", "K", 0),
            ("power", "MW", "W", 6), ("speed", "mm/s", "m/s", -3),
            ("efficiency", "%", "%", 0),
        ]
        # Boundaries and long decimals test arithmetic only. They do not
        # describe plausible measurements for every dimension.
        values = ["0", "1", "0.0000000000000001", "0.625",
                  "9007199254740993.1234567890123456",
                  "999999999999999999999999.9999999999999999"]
        requests, expected = [], []
        with localcontext() as ctx:
            ctx.prec = 70
            for metric, symbol, base, exponent in dimensions:
                scale = Decimal(10) ** exponent
                offset = Decimal("273.15") if symbol == "°C" else Decimal(0)
                for value in values:
                    for error in ["0", "0.077", "1.0000000000000001"]:
                        requests.append([value + " ± " + error, metric, symbol])
                        expected.append((base, Decimal(value) * scale + offset, Decimal(error) * scale))
        call = subprocess.run(["node", "--input-type=module", "-e", SCRIPT],
                              cwd=ROOT, input=json.dumps(requests), capture_output=True,
                              text=True, check=True, timeout=30)
        rows = json.loads(call.stdout)
        self.assertEqual(len(rows), len(expected))
        for i, (row, reference) in enumerate(zip(rows, expected)):
            with self.subTest(case=requests[i]):
                self.assertIsNotNone(row)
                self.assertEqual(row["relation"], "=")
                self.assertEqual((row["unit"], Decimal(row["canonical"]),
                                  Decimal(row["uncertainty"])), reference)
