"""Score locked numeric forecasts after all predictions have been written."""
import json
import hashlib
import sys
from collections import Counter, defaultdict
from pathlib import Path
from fractions import Fraction
from prediction_bounds import conditional_bound, exact


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main(actual, blind, frozen, out):
    cases = json.loads(actual.read_bytes())['cases']
    fit = json.loads(blind.read_bytes())
    predicted = json.loads(frozen.read_bytes())
    assert len(cases) == len(predicted) == len(fit) == 48
    assert len({c['id'] for c in cases}) == 48
    assert sorted(Counter(c['family'] for c in cases).values()) == [4] * 12
    by_family = defaultdict(Counter)
    by_target = defaultdict(Counter)
    totals = Counter()
    records = []
    tol = Fraction(1, 100)
    for row, seen, forecast in zip(cases, fit, predicted):
        xs, ys = row['inputs'], row['values']
        assert xs == [.5, 1, 1.5, 2.5, .75, 2, 3.25] and ys[1] == 1
        assert len(ys) == 7 and all(0 < y < 1000 for y in ys)
        assert seen == [ys[0], ys[2], ys[3]]
        members = forecast['predictions']
        points = list(zip(xs[:4], ys[:4]))
        checks = []
        for j, x in enumerate(xs[4:]):
            truth = exact(ys[j + 4])
            rivals = [exact(m['forecast'][j]) for m in members]
            info = conditional_bound(points, x, rivals, tol)
            line = info['center']
            errors = [abs(value - truth) for value in rivals]
            hits = sum(e <= tol for e in errors)
            passed = bool(errors) and hits == len(errors)
            control = abs(line - truth) <= tol
            fields = dict(targets=1, allAgree=int(passed), anyMatch=int(hits > 0),
                          mixed=int(0 < hits < len(errors)), noForecast=int(not errors),
                          executionError=int('error' in forecast), linear=int(control),
                          onlyTital=int(passed and not control),
                          onlyLinear=int(control and not passed),
                          both=int(passed and control),
                          neither=int(not passed and not control))
            by_target[str(x)].update(fields)
            by_family[row['family']].update(fields)
            totals.update(fields)
            checks.append(dict(x=x, actual=float(truth), simultaneous=passed,
                               matches=hits, linear=float(line), linearPass=control,
                               maxError=float(max(errors)) if errors else None,
                               minError=float(min(errors)) if errors else None,
                               maximumConditionalCurvature=str(info['maximum_curvature'])
                               if info['maximum_curvature'] is not None else None))
        records.append(dict(id=row['id'], family=row['family'], models=len(members),
                            error=forecast.get('error'), forecastSHA256=forecast.get('forecastSHA256'),
                            checks=checks))
    gates = {'atLeast90PercentOverall': 10*totals['allAgree'] >= 9*totals['targets'],
             'atLeast90PercentExtrapolation': 10*by_target['3.25']['allAgree'] >= 9*by_target['3.25']['targets'],
             'atLeastLinear': totals['allAgree'] >= totals['linear']}
    result = dict(scope='Additional blind positive-response study. Success requires every retained rival within 0.01. Any-match is descriptive only. No curvature assumptions were granted or inferred. No scientific approval.',
                  evaluationInputSHA256=digest(actual), fittingInputSHA256=digest(blind),
                  frozenPredictionsSHA256=digest(frozen), totals=totals, byTarget=by_target,
                  byFamily=by_family, gates=gates, passed=all(gates.values()), cases=records)
    with out.open('x') as f:
        json.dump(result, f, ensure_ascii=False, allow_nan=False, indent=2)
        f.write('\n')
    print(json.dumps({'passed': result['passed'], 'gates': gates, 'totals': totals}))


if __name__ == '__main__':
    main(*map(Path, sys.argv[1:]))
