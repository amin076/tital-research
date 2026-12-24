"""Independent accounting over completed receipts. Never loads application modules."""
import hashlib
import json
import sys
from collections import Counter
from pathlib import Path


def read(path):
    return json.loads(path.read_bytes())


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def normalized(text):
    return ' '.join(text.split())


def audit(root, freeze):
    before = read(root / "baseline/scores.json")
    after = read(root / "candidate/scores.json")
    result = read(root / "decision.json")
    numeric = read(root / "response-results.json")
    checks = read(root / "behavior/summary.json")
    inputs = read(root / "blind.json")['cases']
    status = read(root / "status.json")
    assert result['identities']['freeze'] == freeze
    assert digest(root / "decision.json") == status['decisionSHA256']
    assert digest(root / "response-results.json") == status['responseResultsSHA256']
    for key, path in [('before','baseline/scores.json'), ('after','candidate/scores.json'), ('behavior','behavior/summary.json')]:
        assert result['identities']['inputHashes'][key] == digest(root / path)
    assert before['receipt']['fixtureInputSHA256'] == after['receipt']['fixtureInputSHA256'] == digest(root / 'blind.json')
    assert len(inputs) == len(before['rows']) == len(after['rows']) == 72
    changes = Counter()
    cases = []
    failures = []
    armbreakdown = {}
    for arm, scores in [('baseline', before), ('candidate', after)]:
        flow = Counter()
        misses = Counter()
        for case, score in zip(inputs, scores['rows']):
            assert case['id'] == score['id']
            assert not set(case).intersection({'family', 'gold', 'clusterId'})
            raw = read(root / arm / 'raw' / (case['id'] + '.json'))
            assert raw['id'] == case['id']
            if score['completed']:
                assert raw['model'] == 'local-extractive'
                if arm == 'candidate':
                    assert raw['evidencePolicy'] == 'document-v2'
                else:
                    assert 'evidencePolicy' not in raw
            source = {s['id']: s['content'] for s in case['sources']}
            citations = []
            for finding in raw['findings']:
                assert finding['verdict'] == 'INSUFFICIENT' and finding['humanStatus'] == 'PENDING'
                for cite in finding['citations']:
                    original = source[cite['sourceId']]
                    assert normalized(cite['excerpt']) in normalized(original)
                    assert cite['sha256'] == hashlib.sha256(original.encode()).hexdigest()
                    citations.append(cite)
            flow['citations'] += len(citations)
            assert len(citations) == score['citationCount']
            for index, s in enumerate(score['spans']):
                cited = any(cite['sourceId'] == s['sourceId'] and
                            normalized(s['text']) in normalized(cite['excerpt']) for cite in citations)
                assert s['finding'] == (score['completed'] and cited)
                flow['required'] += 1
                flow['evidence'] += s['evidence']
                flow['cited'] += s['finding']
                if not s['finding']:
                    missing = ('execution' if not score['completed'] else
                               'passage' if not s['passage'] else
                               'excerpt' if not s['evidence'] else 'citation')
                    misses[missing] += 1
                    failures.append([arm,case['id'],index,s['sourceId'],s['kind'],missing])
            flow['completeCases'] += score['completeRequiredEvidence']
            flow['completeAtCitation'] += all(s['finding'] for s in score['spans'])
        armbreakdown[arm] = {'stages': dict(flow), 'failuresByFirstStage': dict(misses)}
    for a, b in zip(before['rows'], after['rows']):
        assert a['id'] == b['id']
        changes[('kept' if b['completeRequiredEvidence'] else 'lost') if a['completeRequiredEvidence']
                else ('gained' if b['completeRequiredEvidence'] else 'neither')] += 1
        cases.append([a['id'], a['family'], a['clusterId'], a['longDocument'],
                      a['completeRequiredEvidence'], b['completeRequiredEvidence']])
    assert len(checks['results']) == 36
    problems = []
    for r in checks['results']:
        if r['passed']:
            continue
        problems.append({'id':r['id'],'storage':r['storage'],
                         'eventFailures':[e for e in r['events'] if not e['passed'] or e['atomicOnError'] is False],
                         'predicateFailures':[p for p in r['predicates'] if not p['passed']]})
    assert len(problems) == checks['summary']['failed']
    assert numeric['evaluationInputSHA256'] == freeze['responseDatasetSHA256']
    assert numeric['frozenPredictionsSHA256'] == digest(root / 'forecasts.json')
    assert numeric['fittingInputSHA256'] == digest(root / 'fit.json')
    predictions = [x for c in numeric['cases'] for x in c['checks']]
    assert len(predictions) == 144
    assert sum(x['simultaneous'] for x in predictions) == numeric['totals']['allAgree']
    assert sum(x['linearPass'] for x in predictions) == numeric['totals']['linear']
    return {'scope':'After scoring. No threshold, answer or outcome changed. Missing spans refer to zero-based gold indices.',
            'decisionPassed':result['passed'],'numericPassed':numeric['passed'],
            'failedGates':[x['name'] for x in result['gates'] if not x['passed']],
            'behaviorFailures':problems,'arms':armbreakdown,'pairedCompleteCases':dict(changes),
            'columns':['id','family','cluster','long','baselineComplete','candidateComplete'],
            'cases':cases, 'missingColumns':['arm','id','index','sourceId','kind','firstMissing'],
            'missing':failures}


if __name__ == '__main__':
    where = Path(__file__).resolve().parents[1] / 'evaluation/scientific-results/round7'
    report = audit(Path(sys.argv[1]), read(where/'freeze.json'))
    print(json.dumps(report, indent=2, ensure_ascii=False))
