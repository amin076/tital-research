"""Conditional, finite-data bounds. No fitting, labels or estimated smoothness."""
from fractions import Fraction
from bisect import bisect_left


def exact(x):
    if isinstance(x, bool):
        raise ValueError('expected a rational number')
    return Fraction(str(x))


def line_error(samples, target, measurement_error=0):
    """Linear prediction and exact weights for observations with bounded noise.

    At an unmeasured x, the function must be twice differentiable on the
    hull of x and both knots. For |f''| <= M, error is <= noise + factor*M.
    Outside the knots the absolute interpolation weights amplify noise.
    """
    points = sorted((exact(x), exact(y)) for x, y in samples)
    xs = [x for x, _ in points]
    x, eps = exact(target), exact(measurement_error)
    if len(xs) < 2 or len(set(xs)) != len(xs) or x in xs or eps < 0:
        raise ValueError('distinct knots, unseen target and nonnegative error required')
    i = max(1, min(len(xs) - 1, bisect_left(xs, x)))
    (a, u), (b, v) = points[i - 1:i + 1]
    w = (x - a) / (b - a)
    return {
        'interval': (min(x, a), max(x, b)), 'knots': (a, b),
        'center': u + w * (v - u),
        'noise': (abs(1 - w) + abs(w)) * eps,
        'factor': abs((x - a) * (x - b)) / 2
    }


def conditional_bound(samples, target, predictions, tolerance, measurement_error=0, curvature=None):
    """Return an upper bound for every supplied prediction under an explicit assumption."""
    if exact(tolerance) < 0 or (curvature is not None and exact(curvature) < 0):
        raise ValueError('negative tolerance or curvature')
    line = line_error(samples, target, measurement_error)
    offsets = [abs(exact(y) - line['center']) for y in predictions]
    if not offsets:
        return {**line, 'status': 'ABSTAIN', 'maximum_curvature': None}
    fixed = max(offsets) + line['noise']
    margin = exact(tolerance) - fixed
    out = {**line, 'maximum_curvature': margin / line['factor'] if margin >= 0 else None}
    if curvature is None:
        return {**out, 'status': 'ASSUMPTION_REQUIRED'}
    worst = fixed + line['factor'] * exact(curvature)
    return {**out, 'upper_error': worst, 'status':
            'CONDITIONAL_BOUND' if worst <= exact(tolerance) else 'NOT_CERTIFIED'}


def indistinguishable_pair(samples, target, separation, evaluation_point):
    """Two positive smooth responses agreeing at every training point.

    They differ by separation at target. This is an existence witness for
    arbitrary positive responses, not a physically validated model.
    """
    points = [(exact(x), exact(y)) for x, y in samples]
    xs = [x for x, _ in points]
    t, delta, x = map(exact, (target, separation, evaluation_point))
    if (not points or len(set(xs)) != len(xs) or t in xs or delta <= 0
            or any(y <= 0 for _, y in points)):
        raise ValueError('invalid witness domain')
    base = Fraction(0)
    bump = Fraction(1)
    for a, value in points:
        basis = Fraction(1)
        for b in xs:
            if a != b:
                basis *= (x - b) / (a - b)
        base += value * basis ** 2
        bump *= (x - a) / (t - a)
    return base, base + delta * bump ** 2
