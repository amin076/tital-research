"""Score forecasts outside the Node process, keeping all evaluation responses out of the input."""
import hashlib
import json
import math
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
WORKER = ROOT / 'scripts/law-worker.mjs'
TOLERANCE = 0.00001
GOAL = 0.90


def digest(data):
    return hashlib.sha256(data).hexdigest()


def encoded(data):
    return json.dumps(data, separators=(',', ':'), allow_nan=False).encode()


def shapes(a, b):
    # Positive dimensionless responses. All values are scaled by the actual
    # reference. No law name or parameters are supplied to the worker.
    return {
        'scale_power': lambda r: r ** b,
        'mixed_log': lambda r: 1 + a * (r-1) + a * b * (r-1) * math.log(r),
        'reciprocal': lambda r: 1 + a * (1/r-1),
        'quadratic': lambda r: 1 + a * (r-1) + a*b * (r-1)**2,
        'shifted_power': lambda r: 1 + a * (r**b - 1),
        'relaxation': lambda r: 1 - a * math.expm1(-b * (r-1)),
        'growth': lambda r: math.exp(a*(r-1)),
        'curved_log': lambda r: math.exp(a*(r-1) - a*b*(r-1)**2),
        'log_power': lambda r: math.exp(a*math.log(r) + a*b*math.log(r)**2),
        'saturation': lambda r: r*(1+b)/(r+b),
        'rational_quadratic': lambda r: 1/(1+a*(r-1)+a*b*(r-1)**2),
        'offset_pole': lambda r: 1 + a*(r-1)/(1+.5*b*(r-1)),
        'root_shift': lambda r: math.sqrt(1+a*(r-1)),
        'root_curvature': lambda r: math.sqrt(1+a*(r*r-1)),
        'inverse_root': lambda r: 1/math.sqrt(1+a*(r-1)),
        'logistic': lambda r: 2/(1+math.exp(-b*(r-1))),
        'oscillation': lambda r: 1+a*math.sin(b*(r-1)),
        'threshold': lambda r: 1+a*max(0, r-1.3-b/4),
    }


def material():
    records = []
    for j, (a, b, x0, y0) in enumerate([(0.09, 0.43, 1, 1), (0.18, 0.77, 2, 7),
                                          (0.22, 1.17, 0.4, 0.08), (0.27, 1.49, 11, 100)]):
        grid = [0.47+j*.01, 1.37+j*.03, 2.32+j*.02, 0.79-j*.01, 1.94-j*.02,
                0.63+j*.02, 1.72-j*.01, 0.25+j*.01, 3.05+j*.03]
        for family, fn in shapes(a, b).items():
            ys = [y0*fn(r) for r in grid]
            assert all(y > 0 and math.isfinite(y) for y in ys) and fn(1.0) == 1.0
            case = dict(levels=[x0*r for r in grid], prefix=ys[:5],
                        reference=dict(x=x0, y=y0), tolerance=TOLERANCE*y0)
            records.append((family, j, case, ys[5:]))
    return records


def main(kind, destination):
    records = material()
    inputs = encoded([r[2] for r in records])
    # Only anonymous settings and observed prefixes cross this boundary.
    worker = subprocess.run(['node', str(WORKER), kind], input=inputs,
                            stdout=subprocess.PIPE, check=True, timeout=360, cwd=ROOT)
    outputs = json.loads(worker.stdout)
    assert len(records) == len(outputs)
    groups = {}
    failures = []
    for (family, j, case, truth), outcome in zip(records, outputs):
        assert len(outcome['forecasts']) == len(truth) == 4
        for i, (value, target) in enumerate(zip(outcome['forecasts'], truth)):
            setting = case['levels'][5+i]
            inside = min(case['levels'][:5]) < setting < max(case['levels'][:5])
            assert inside == (i < 2)
            group = 'interpolation' if inside else 'extrapolation'
            passed = value is not None and abs(value-target) <= case['tolerance']
            for name in ['all', group, family]:
                row = groups.setdefault(name, dict(total=0, correct=0, wrong=0, abstained=0))
                row['total'] += 1
                row['correct' if passed else 'abstained' if value is None else 'wrong'] += 1
            if not passed:
                failures.append([family, j, i, outcome['status'], outcome['surviving'], value, target])
    for row in groups.values():
        row['accuracy'] = row['correct']/row['total']
    goals = {k: groups[k]['accuracy'] >= GOAL for k in ['all', 'interpolation', 'extrapolation']}
    source = subprocess.check_output(['node','--input-type=module','-e',
        "import {sourceIdentity} from './evaluation/identity.mjs';process.stdout.write((await sourceIdentity('.')).repositorySourceSHA256)"], cwd=ROOT)
    report = dict(scope='Synthetic authored development only. Three fit readings, two frozen challenges, four omitted settings. Fixed reference. No independent acceptance.',
                  kind=kind, profiles=len(records), families=18, target=GOAL, tolerancePerReference=TOLERANCE,
                  scriptSHA256=digest(Path(__file__).read_bytes()), workerSHA256=digest(WORKER.read_bytes()),
                  sourceSHA256=source.decode(), inputsSHA256=digest(inputs), predictionsSHA256=digest(worker.stdout),
                  answersSHA256=digest(encoded([r[3] for r in records])), goals=goals, groups=groups,
                  failureFields=['family','profile','target','status','survivors','forecast','truth'], failures=failures)
    with Path(destination).open('x') as f:
        json.dump(report, f, indent=2, allow_nan=False)
        f.write('\n')
    print(kind, {k:groups[k] for k in goals})
    print('misses by family', {k:v['total']-v['correct'] for k,v in groups.items() if k not in goals and v['correct']!=v['total']})
    return 0 if all(goals.values()) else 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1],sys.argv[2]))
