"""Cross-check the JS envelope against exact Python arithmetic, synthetic only."""
from fractions import Fraction as Q
from itertools import combinations
from pathlib import Path
import json
import random
import subprocess
import unittest

from prediction_bounds import line_error

ROOT = Path(__file__).resolve().parents[1]
GRID = [Q(1, 4), Q(7, 8), Q(9, 4), Q(1, 8), Q(5, 8), Q(11, 8), Q(3), Q(4)]
TOL = Q(1, 100)
ERROR = Q(1, 1000)


def sample(rng, degree):
    # Polynomials in z=(x-1)/4 on [1/8,4]. There |z|<=1, |dz/dx|=1/4.
    # Sum of absolute coefficients <1, so every true response is positive.
    weights = [Q(rng.randint(-10, 10), 128) for _ in range(degree)]
    curvature = sum(abs(c)*k*(k-1)/16 for k, c in enumerate(weights, 1))

    def response(x):
        return 1 + sum(c*((x-1)/4)**k for k, c in enumerate(weights, 1))

    def reading(x):
        y = response(x) + ERROR*rng.randint(-8, 8)/10
        # The string is the same decimal the JS implementation will use.
        measured = round(float(y), 10)
        assert abs(Q(str(measured))-response(x)) <= ERROR
        return measured

    ids = ['v'+str(i) for i in range(len(GRID))]
    fit = [reading(x) for x in GRID[:3]]
    scaling = dict(reference=dict(memberId='ref', x=1, y=1),
                   levels=[dict(observationId=k, x=float(x)) for k, x in zip(ids, GRID)],
                   induction=dict(fitIds=ids[:3], transfer=dict(
                       measurementError=float(ERROR), maximumAbsoluteSecondDerivative=float(curvature),
                       domain=[.125, 4], assumptionSHA256='a'*64)))
    protocol = dict(spec=dict(scaling=scaling, observations=[dict(id=k, tolerance=float(TOL)) for k in ids]),
                    attempts=[dict(receipt=dict(observationId=k, result=dict(value=y))) for k, y in zip(ids, fit)])
    # Dummy constant and affine rivals exercise the max over a set. No truth
    # or generating coefficients are supplied to the interval implementation.
    rivals = [{k: 1 for k in ids}, {k: float(1+(x-1)/32) for k, x in zip(ids, GRID)}]
    frozen = dict(fit=[], families=[dict(predictions=r) for r in rivals])
    knots = [(Q(1), Q(1))]+[(x, Q(str(y))) for x, y in zip(GRID, fit)]
    expected = {}
    for k, x in zip(ids[3:], GRID[3:]):
        bounds = [line_error(pair, x, ERROR) for pair in combinations(knots, 2)]
        low = max(b['center']-b['noise']-curvature*b['factor'] for b in bounds)
        high = min(b['center']+b['noise']+curvature*b['factor'] for b in bounds)
        truth = response(x)
        worst = max(abs(Q(str(r[k]))-edge) for r in rivals for edge in (low, high))
        expected[k] = low, high, worst, truth
    return [protocol, frozen], expected


class Transfer(unittest.TestCase):
    def test_envelopes(self):
        rng = random.Random(648592)
        tests = [sample(rng, 1+i % 9) for i in range(256)]
        script = """
          import {readFileSync} from 'node:fs';
          import {transferPreview} from './src/director/transfer.mjs';
          const rows=JSON.parse(readFileSync(0,'utf8'));
          console.log(JSON.stringify(rows.map(args=>transferPreview(...args))));
        """
        output = subprocess.run(['node','--input-type=module','-e',script], check=True,
                                input=json.dumps([row for row,_ in tests]), cwd=ROOT,
                                capture_output=True, text=True)
        results = json.loads(output.stdout)
        self.assertEqual(len(results), len(tests))
        supported = 0
        for (_, expected), report in zip(tests, results):
            self.assertEqual(report['status'], 'CONDITIONAL_ONLY')
            self.assertEqual(len(report['targets']), len(expected))
            for row in report['targets']:
                lo, hi, worst, truth = expected.pop(row['observationId'])
                self.assertEqual((Q(row['lower']), Q(row['upper'])), (lo, hi))
                self.assertLessEqual(lo, truth)
                self.assertLessEqual(truth, hi)
                self.assertEqual(Q(row['midpoint']), (lo+hi)/2)
                self.assertEqual(Q(row['midpointError']), (hi-lo)/2)
                self.assertEqual(Q(row['allRivalsError']), worst)
                self.assertEqual(row['rivalStatus']=='CONDITIONAL_BOUND', worst <= TOL)
                self.assertEqual(row['midpointWithinTolerance'], (hi-lo)/2 <= TOL)
                supported += int(row['midpointWithinTolerance'])
        self.assertGreater(supported, 0)
        self.assertLess(supported, len(tests)*5)
        print(f'Development only: {supported}/{len(tests)*5} midpoint bounds within tolerance')
