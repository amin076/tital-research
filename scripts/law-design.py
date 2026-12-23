"""Additional development arm. Only the order within the original five measured settings may change."""
import json
from pathlib import Path
import runpy
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "scripts/law-development.py"
base = runpy.run_path(str(SOURCE))
encoded, digest = base["encoded"], base["digest"]
SELECT = """
import {readFileSync} from 'node:fs';
import {selectFitTriple} from './src/director/induction.mjs';
const grids=JSON.parse(readFileSync(0,'utf8'));
const choices=grids.map(({x,settings})=>selectFitTriple(
  settings.map((x,observationId)=>({x,observationId})),x));
process.stdout.write(JSON.stringify(choices));
"""


def run_js(code, data):
    return subprocess.check_output(["node", "--input-type=module", "-e", code], cwd=ROOT,
                                   input=encoded(data), timeout=90)


def score(kind, data, original):
    predictions = subprocess.check_output(["node", str(base["WORKER"]), kind], cwd=ROOT,
                                          input=data, timeout=360)
    outputs = json.loads(predictions)
    assert len(outputs) == len(original)
    failures, groups = [], {}
    for (family, profile, case, targets), output in zip(original, outputs):
        assert len(output["forecasts"]) == len(targets) == 4
        for i, (value, target) in enumerate(zip(output["forecasts"], targets)):
            x = case["levels"][5+i]
            inside = min(case["levels"][:5]) < x < max(case["levels"][:5])
            assert inside == (i < 2)
            correct = value is not None and abs(target-value) <= case["tolerance"]
            label = "correct" if correct else "abstained" if value is None else "wrong"
            if not correct:
                failures.append([family, profile, i, output["status"], output["surviving"], value, target])
            for name in ["all", "interpolation" if inside else "extrapolation", family]:
                row = groups.setdefault(name, dict(total=0, correct=0, wrong=0, abstained=0))
                row["total"] += 1
                row[label] += 1
    for row in groups.values():
        row["accuracy"] = row["correct"]/row["total"]
    goals = {k: groups[k]["accuracy"] >= base["GOAL"] for k in ["all", "interpolation", "extrapolation"]}
    print(kind, {k: groups[k] for k in goals})
    print("misses", {k: v["total"]-v["correct"] for k, v in groups.items()
                     if k not in goals and v["total"] != v["correct"]})
    return dict(kind=kind, groups=groups, goals=goals, predictionsSHA256=digest(predictions), failures=failures)


def main(path):
    records = base["material"]()
    control = json.loads((ROOT / "docs/law-control.json").read_text())
    assert digest(SOURCE.read_bytes()) == control["scriptSHA256"]
    assert digest(base["WORKER"].read_bytes()) == control["workerSHA256"]
    assert digest(encoded([r[2] for r in records])) == control["inputsSHA256"]
    assert digest(encoded([r[3] for r in records])) == control["answersSHA256"]
    assert base["GOAL"] == control["target"] and base["TOLERANCE"] == control["tolerancePerReference"]
    # No responses, parameters, family labels or target positions go into design.
    grids = [dict(x=c["reference"]["x"], settings=c["levels"][:5]) for _, _, c, _ in records]
    choices = json.loads(run_js(SELECT, grids))
    assert len(choices) == len(records)
    orders, material = {}, []
    for choice, (_, j, case, _) in zip(choices, records):
        fit = choice["fitIds"]
        order = fit + [i for i in range(5) if i not in fit]
        assert len(fit) == 3 and sorted(order) == list(range(5))
        assert orders.setdefault(j, order) == order
        levels = [case["levels"][i] for i in order] + case["levels"][5:]
        prefix = [case["prefix"][i] for i in order]
        assert sorted(zip(levels[:5], prefix)) == sorted(zip(case["levels"], case["prefix"]))
        material.append(dict(case, levels=levels, prefix=prefix))
    data = encoded(material)
    results = [score(kind, data, records) for kind in
               ["SPARSE_RESPONSE_V1", "COMPOSED_RESPONSE_V2", "SEGMENTED_RESPONSE_V3"]]
    source = run_js("import {sourceIdentity} from './evaluation/identity.mjs';"
                    "process.stdout.write((await sourceIdentity('.')).repositorySourceSHA256)", None)
    report = dict(scope="Exploratory development after inspecting failures. Same five inputs and four targets. No blind validation.",
                  sourceSHA256=source.decode(), designScriptSHA256=digest(Path(__file__).read_bytes()),
                  scriptSHA256=control["scriptSHA256"], workerSHA256=control["workerSHA256"],
                  originalInputsSHA256=control["inputsSHA256"], answersSHA256=control["answersSHA256"],
                  inputsSHA256=digest(data), target=base["GOAL"], tolerancePerReference=base["TOLERANCE"],
                  orderWithinFive=orders, failureFields=control["failureFields"], arms=results)
    with Path(path).open("x") as output:
        json.dump(report, output, indent=2, allow_nan=False)
        output.write("\n")
    return 0 if all(results[-1]["goals"].values()) else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
