"""Separate budget. Supply a maximum of one requested instrument response, never held targets."""
import json
import math
from pathlib import Path
import runpy
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
design = runpy.run_path(str(ROOT / "scripts/law-design.py"))
base, encoded, digest = design["base"], design["encoded"], design["digest"]
worker = ROOT / "scripts/law-active.mjs"
params = [(0.09, 0.43), (0.18, 0.77), (0.22, 1.17), (0.27, 1.49)]


def original():
    report = json.loads((ROOT / "docs/law-design.json").read_text())
    assert digest(design["SOURCE"].read_bytes()) == report["scriptSHA256"]
    assert digest(base["WORKER"].read_bytes()) == report["workerSHA256"]
    records, inputs = base["material"](), []
    for _, j, item, _ in records:
        order = report["orderWithinFive"][str(j)]
        assert sorted(order) == list(range(5))
        inputs.append(dict(item, levels=[item["levels"][i] for i in order]+item["levels"][5:],
                           prefix=[item["prefix"][i] for i in order]))
    data = encoded(inputs)
    assert digest(data) == report["inputsSHA256"]
    assert digest(encoded([row[3] for row in records])) == report["answersSHA256"]
    arm = report["arms"][-1]
    raw = subprocess.check_output(["node", str(base["WORKER"]), arm["kind"]], input=data, cwd=ROOT, timeout=300)
    assert digest(raw) == arm["predictionsSHA256"]
    return records, inputs, json.loads(raw), report


def run(records, inputs, prior):
    process = subprocess.Popen(["node", str(worker)], cwd=ROOT, stdin=subprocess.PIPE, stdout=subprocess.PIPE)

    def send(data):
        process.stdin.write(encoded(data)+b"\n")
        process.stdin.flush()

    trace = []
    try:
        send(len(inputs))
        for i, (case, baseline) in enumerate(zip(inputs, prior)):
            ref = case["reference"]
            coords = sorted(case["levels"]+[ref["x"]])
            # Log-midpoints of every adjacent pair, set without responses.
            probes = [math.sqrt(a*b) for a, b in zip(coords, coords[1:])]
            assert not set(coords).intersection(probes)
            send(dict(case, probes=probes))
            request = json.loads(process.stdout.readline())
            assert request["index"] == i
            assert request["before"] == {k: v for k, v in baseline.items() if k != "frozen"}, (i, request, baseline)
            index = request["probe"]
            assert type(index) is int and -1 <= index < len(probes)
            x = None if index == -1 else probes[index]
            family, profile, _, truth = records[i]
            law = base["shapes"](*params[profile])[family]
            expected = [ref["y"]*law(level/ref["x"]) for level in case["levels"]]
            assert all(math.isclose(a,b) for a,b in zip(expected, case["prefix"]+truth))
            value = None if x is None else ref["y"]*law(x/ref["x"])
            send(value)
            out = json.loads(process.stdout.readline())
            assert out["cost"] == 5 + (x is not None)
            trace.append(dict(family=family, profile=profile, x=x, value=value, frozen=request["frozen"], **out))
        process.stdin.close()
        assert process.wait(timeout=10) == 0
    finally:
        if process.poll() is None:
            process.kill()
            process.wait()
    return trace


def main(destination):
    records, inputs, prior, report = original()
    trace = run(records, inputs, prior)
    groups, misses, regressions = {}, [], []
    for i, ((family, j, case, truth), row) in enumerate(zip(records, trace)):
        assert len(row["forecasts"]) == len(truth) == 4
        for k, (pred, target) in enumerate(zip(row["forecasts"], truth)):
            correct = pred is not None and abs(pred-target) <= case["tolerance"]
            label = "correct" if correct else "abstained" if pred is None else "wrong"
            for name in ["all", "interpolation" if k < 2 else "extrapolation", family]:
                count = groups.setdefault(name, dict(total=0, correct=0, wrong=0, abstained=0))
                count["total"] += 1
                count[label] += 1
            if not correct:
                misses.append([family, j, k, row["status"], row["surviving"], pred, target])
                prev = prior[i]["forecasts"][k]
                if prev is not None and abs(prev-target) <= case["tolerance"]:
                    regressions.append([family, j, k])
    for count in groups.values():
        count["accuracy"] = count["correct"]/count["total"]
    goals = {k: groups[k]["accuracy"] >= report["target"] for k in ["all", "interpolation", "extrapolation"]}
    source = design["run_js"]("import {sourceIdentity} from './evaluation/identity.mjs';"
                               "process.stdout.write((await sourceIdentity('.')).repositorySourceSHA256)", None)
    cost = sum(r["cost"] for r in trace)
    result = dict(scope="Additional diagnostic budget on exposed synthetic development examples. No independent decision.",
                  originalInputsSHA256=report["inputsSHA256"], answersSHA256=report["answersSHA256"],
                  scriptSHA256=digest(Path(__file__).read_bytes()), workerSHA256=digest(worker.read_bytes()),
                  sourceSHA256=source.decode(), reproducedFiveReadingSHA256=report["arms"][-1]["predictionsSHA256"],
                  ordinaryCost=5*len(trace), totalCost=cost, additionalReadings=cost-5*len(trace),
                  target=report["target"], tolerancePerReference=report["tolerancePerReference"],
                  goals=goals, groups=groups, failureFields=report["failureFields"], failures=misses,
                  regressions=regressions, trace=trace)
    with Path(destination).open("x") as out:
        json.dump(result, out, indent=2, allow_nan=False)
        out.write("\n")
    print("cost", cost, "regressions", regressions, {k: groups[k] for k in goals})
    print("misses", [m[:3] for m in misses])
    return 0 if all(goals.values()) and not regressions else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
