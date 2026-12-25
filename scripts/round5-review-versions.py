"""Read only the sealed synthetic event logs. No engine imports, writes or rescoring."""
import hashlib
import json
from collections import Counter
from pathlib import Path
from zipfile import ZipFile

LEDGER = Path(__file__).resolve().parents[1]/'evaluation/scientific-results/round5'
ARCHIVE = LEDGER / 'round5-evidence.zip'
DIGEST = 'e0831dbdb8062f51e0b3a47bac44893c73055f2363e8462a6b90b7fe4671912f'


def collect(scenarios, results):
    rows = []
    for trace in results:
        writes = {}
        scenario = scenarios[trace['id']]
        assert len(trace['events']) == len(scenario['events'])
        for event, logged in zip(scenario['events'], trace['events']):
            assert logged['id'] == event['id'] and logged['type'] == event['type']
            data = event.get('payload', {})
            result = logged.get('result') or {}
            if event['type'] in ('RECORD_CLAIM', 'RECORD_LESSON') and logged['passed'] and result:
                writes[data['nodeId']] = (event['id'], result['version'])
            if event['type'] != 'REVIEW_NODE':
                continue
            expected = bool(event.get('expectError', False))
            assert logged['expectedError'] == expected
            if expected:
                status = 'EXPECTED_REFUSAL' if logged['passed'] else 'EXPECTED_ERROR_MISSING'
            elif not logged['passed']:
                status = 'UNEXPECTED_REFUSAL'
            elif result.get('historical'):
                status = 'HISTORICAL_REVIEW'
            else:
                continue
            write_id, write_version = writes[data['nodeId']]
            rows.append(dict(storage=trace['storage'], scenario=trace['id'], event=event['id'],
                             node=data['nodeId'], decision=data['decision'], requested=data.get('version'),
                             lastWriteEvent=write_id, lastWriteVersion=write_version,
                             versionReturnedAfterReview=result.get('version'),
                             atomicOnError=logged.get('atomicOnError'), status=status,
                             message=(logged.get('error') or {}).get('message')))
    return rows


def main():
    assert hashlib.sha256(ARCHIVE.read_bytes()).hexdigest() == DIGEST
    with ZipFile(ARCHIVE) as z:
        scenarios = json.loads(z.read('engine-behavior-holdout.json'))['scenarios']
        report = json.loads(z.read('behavior/summary.json'))
        freeze = json.loads(z.read('freeze.json'))
        assert hashlib.sha256(z.read('engine-behavior-holdout.json')).hexdigest() == freeze['behaviorDatasetSHA256']
        assert hashlib.sha256(z.read('behavior/summary.json')).hexdigest() == json.loads(
            z.read('decision.json'))['identities']['inputHashes']['behavior']
    rows = collect({s['id']:s for s in scenarios}, report['results'])
    counts = {store:dict(Counter(r['status'] for r in rows if r['storage'] == store))
              for store in sorted({row['storage'] for row in report['results']})}
    for row in rows:
        if row['status'] == 'UNEXPECTED_REFUSAL':
            assert row['decision'] == 'APPROVE' and row['requested'] < row['lastWriteVersion']
            assert row['atomicOnError'] and row['message'].startswith('Stale memory approval')
    print(json.dumps({'archiveSHA256': DIGEST,
                      'scope':'Post-score diagnostic. Last record receipt is not necessarily the current version. '
                              'Invalidation itself may advance the version. Refusals and historical decisions '
                              'are preserved. No event, label or decision has been remapped.',
                      'byStorage': counts, 'events':rows}, indent=2))


if __name__ == '__main__':
    main()
