import unittest
from fractions import Fraction as Q
from prediction_bounds import conditional_bound, line_error, indistinguishable_pair


class Bounds(unittest.TestCase):
    def test_exact_quadratic_is_sharp_inside_and_outside(self):
        knots = [(0, 1), (1, 2)]
        for x in (Q(1, 3), Q(-1, 2), Q(5, 2)):
            line = line_error(knots, x)
            self.assertEqual(abs(1 + x*x - line['center']), 2 * line['factor'])
            bound = conditional_bound(knots, x, [line['center']], 2 * line['factor'], curvature=2)
            self.assertEqual(bound['status'], 'CONDITIONAL_BOUND')
            self.assertEqual(bound['maximum_curvature'], 2)

    def test_noise_grows_outside_the_measurement_range(self):
        knots = [(0, 1), (1, 2)]
        self.assertEqual(line_error(knots, .5, .01)['noise'], Q(1, 100))
        self.assertEqual(line_error(knots, 2, .01)['noise'], Q(3, 100))
        self.assertEqual(conditional_bound(knots, 2, [3], .01, .01, 0)['status'], 'NOT_CERTIFIED')

    def test_no_cherry_picking_or_inferred_bound(self):
        points = [(0, 1), (1, 2)]
        self.assertEqual(conditional_bound(points, .5, [1.5], .01)['status'], 'ASSUMPTION_REQUIRED')
        self.assertEqual(conditional_bound(points, .5, [], .01, curvature=0)['status'], 'ABSTAIN')
        out = conditional_bound(points, .5, [1.5, 2], .01, curvature=0)
        self.assertIsNone(out['maximum_curvature'])
        self.assertEqual(out['status'], 'NOT_CERTIFIED')
        for data, x in [([(0, 1), (0, 2)], .5), (points, 0)]:
            with self.assertRaises(ValueError):
                line_error(data, x)

    def test_any_finite_measurements_allow_incompatible_smooth_extensions(self):
        data = [(.5, .62), (1, 1), (1.5, 1.2), (2.5, 1.91)]
        for target in (.75, 2, 3.25):
            for x, y in data:
                a, b = indistinguishable_pair(data, target, .03, x)
                self.assertEqual(a, b)
                self.assertEqual(a, Q(str(y)))
            a, b = indistinguishable_pair(data, target, .03, target)
            self.assertGreater(a, 0)
            self.assertGreater(b - a, 2 * Q(1, 100))
