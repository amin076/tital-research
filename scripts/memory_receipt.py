"""Check one operator line offline. Never mint a credential or authorize release."""
import datetime
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import tempfile

PREFIX = 'TITAL-MEMORY '
HASH = re.compile('[0-9a-f]{64}')
SPACE = re.compile('science-lab-verify-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}')
FIRST_RUNTIME = '462ec443032b889305f82470993bbbfe35b344d9ee682adbdb2aee8c14a90786'
FIELDS = {'stage', 'live', 'releaseAuthorized', 'dataAttempted', 'createdReader', 'addedBinding'}
OPTIONAL = {'createdMintRole', 'temporaryDelegation', 'stopReason'}
PROMPT_STOPS = {'empty-response', 'unrecognized-response', 'input-ended', 'interrupted'}
RESTORE = {'readings', 'runs', 'corrections', 'paused', 'restored', 'scientificStatus',
           'sourceSHA256', 'archiveSHA256', 'generation'}
BEFORE = {'target', 'source-mismatch', 'reader-inventory', 'confirmation',
          'existing-writer-authorization', 'create-reader', 'reader-identity', 'reader-authorization',
          'reader-policy', 'reader-preflight', 'insufficient-session-lifetime'}


def require(condition):
    if not condition:
        raise ValueError('Inconsistent operator record')


def unique(pairs):
    obj = dict(pairs)
    require(len(pairs) == len(obj))
    return obj


def assess(line, expected):
    """Return a fixed-schema summary with no workspace, object location or raw input."""
    require(isinstance(expected, str) and HASH.fullmatch(expected))
    require(len(line) <= 8192 and line.isascii())
    line = line.removesuffix('\n').removesuffix('\r')
    require(line.startswith(PREFIX) and '\n' not in line and '\r' not in line)
    data = json.loads(line[len(PREFIX):], object_pairs_hook=unique)
    require(type(data) is dict and FIELDS <= data.keys())
    require(all(type(data[k]) is bool for k in FIELDS - {'stage'}))
    require(data['releaseAuthorized'] is False)
    stage = data['stage']
    require(stage in BEFORE | {'synthetic-restore', 'complete'})
    require(data['live'] == (stage == 'complete'))
    require(data['dataAttempted'] == (stage in ('synthetic-restore', 'complete')))
    if 'stopReason' in data:
        if data['stopReason'] == 'reader-state-changed':
            require(stage in ('reader-inventory', 'reader-policy'))
        else:
            require(stage in ('confirmation', 'existing-writer-authorization', 'reader-authorization'))
            require(data['stopReason'] in PROMPT_STOPS)
    allowed = FIELDS | OPTIONAL
    if data['dataAttempted']:
        allowed.add('workspace')
        require(SPACE.fullmatch(data['workspace']))
    if data['live']:
        allowed |= RESTORE
        require(RESTORE <= data.keys())
    require(data.keys() <= allowed)
    changes = data.get('temporaryDelegation', [])
    require(type(changes) is list and len(changes) <= 2)
    if 'createdMintRole' in data:
        require(data['createdMintRole'] is True)
    seen = set()
    for entry in changes:
        require(type(entry) is dict and set(entry) == {'target', 'expiresUTC', 'removed'})
        target = entry['target']
        require(target in ('writer','reader') and target not in seen)
        require(type(entry['removed']) is bool)
        require(re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ', entry['expiresUTC']))
        datetime.datetime.strptime(entry['expiresUTC'], '%Y-%m-%dT%H:%M:%SZ')
        seen.add(target)
    cleanup = all(entry['removed'] for entry in changes)
    report = dict(stage=stage, temporaryBindings=len(changes),
                  cleanup=('REMOVAL_REPORTED' if cleanup else 'REVIEW_REQUIRED') if changes else 'NONE_REPORTED',
                  dataAttempted=data['dataAttempted'], createdReader=data['createdReader'],
                  addedBinding=data['addedBinding'], createdMintRole=data.get('createdMintRole',False),
                  independentlyVerified=False, releaseAuthorized=False, scientificStatus='UNVERIFIED')
    if 'stopReason' in data:
        report['stopReason'] = data['stopReason']
    if data['live']:
        for field, n in [('runs',1),('readings',1),('corrections',2)]:
            require(type(data[field]) is int and data[field] == n)
        require(data['paused'] is True and data['restored'] is True)
        require(data['scientificStatus'] == 'UNVERIFIED')
        require(re.fullmatch('[1-9][0-9]{0,24}',data['generation']))
        require(HASH.fullmatch(data['archiveSHA256']) and HASH.fullmatch(data['sourceSHA256']))
        require(not data['createdReader'] or data['addedBinding'])
        require(not data.get('createdMintRole') or changes)
        match = data['sourceSHA256'] == expected
        report.update(sourceMatches=match, runs=1, readings=1, corrections=2, paused=True, restored=True)
        if match and cleanup:
            # Operator evidence only, not a signature. Keep identifiers and digests private.
            raw = json.dumps(data,sort_keys=True,separators=(',',':')).encode('ascii')
            report.update(status='OPERATOR_REPORTED_RESTORE', sourceSHA256=expected,
                          receiptSHA256=hashlib.sha256(raw).hexdigest())
            return report
    report['status'] = 'HOLD'
    return report


def save_local(line, expected):
    """Save one validated operator record in a fresh owner-only file, outside the checkout."""
    assess(line, expected)
    fd, name = tempfile.mkstemp(dir=Path.home(), prefix='.tital-memory-', suffix='.jsonl')
    try:
        with os.fdopen(fd, 'w', encoding='ascii') as stream:
            stream.write(line.rstrip('\r\n') + '\n')
            stream.flush()
            os.fsync(stream.fileno())
    except BaseException:
        Path(name).unlink(missing_ok=True)
        raise
    return Path(name)


def main():
    try:
        require(len(sys.argv) in (1,2))
        raw = sys.stdin.buffer.read(8193).decode('ascii')
        report = assess(raw, sys.argv[1] if len(sys.argv)==2 else FIRST_RUNTIME)
    except (ValueError, TypeError, KeyError, RecursionError, OverflowError):
        report = dict(status='INVALID_OR_MISSING', releaseAuthorized=False, independentlyVerified=False)
    print(json.dumps(report, sort_keys=True))
    return 0 if report['status'] == 'OPERATOR_REPORTED_RESTORE' else 2


if __name__ == '__main__':
    sys.exit(main())
