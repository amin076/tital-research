from fractions import Fraction as Q
from itertools import product
import unittest

from symmetry_audit import (dimensions, TURN, MIRROR, reflected_term, step, grid, report)


class PhysicalAssumptions(unittest.TestCase):
    def test_orbits(self):
        for n in range(1, 11):
            self.assertEqual(grid(n, False)["outside"], n)
            self.assertTrue(grid(n, True)["fourthPowerIdentity"])

    def test_dimensions(self):
        for gens, counts in [([], [2, 8, 20]), ([TURN], [0, 2, 4]), ([MIRROR, TURN], [0, 1, 2])]:
            self.assertEqual([dimensions(d, gens) for d in range(3)], counts)
        self.assertEqual(dimensions(2, [TURN, TURN]), 4)
        with self.assertRaises(ValueError):
            dimensions(2, [((1, 2, 2, 3), TURN[1])])

    def test_actions(self):
        for a, b, c, d in product([-1, 0, 1], repeat=4):
            x, y = reflected_term((a, b, c, d))
            self.assertEqual(reflected_term((b, c, d, a)), (y, -x))
        result = report()["mirror"]
        self.assertNotEqual(list(result["transformedInputOutput"]), result["transformedOutput"])

    def test_symplectic_is_insufficient(self):
        self.assertEqual(report()["oscillator"][0]["energy"], "13/32")
        for q, p, h in product(range(-2, 3), range(-2, 3), [Q(1, 5), Q(1, 2), Q(1)]):
            x, y = step(q, p, h)
            self.assertEqual(step(x, y, -h), (q, p))
            self.assertEqual((1-h*h/4)*(x*x-q*q), p*p-y*y)
        for row in report()["oscillator"]:
            self.assertEqual(row["determinant"], "1")
            self.assertNotEqual(row["energy"], row["initial"])
