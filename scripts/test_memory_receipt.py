"""Operator accounting is independent of the actual cloud test."""
from contextlib import redirect_stdout, redirect_stderr
import io
import json
import tempfile
from unittest.mock import patch
import cloud_memory_operator as op
from pathlib import Path
import subprocess
import sys
import unittest

from memory_receipt import assess, FIRST_RUNTIME, PREFIX, save_local


def sample(**patch):
    record = dict(stage='complete', live=True, dataAttempted=True, releaseAuthorized=False, createdReader=True,
                  addedBinding=True, workspace='science-lab-verify-aaff0011-aaaa-4000-8333-777777777777',
                  paused=True, restored=True, runs=1, readings=1, corrections=2, scientificStatus='UNVERIFIED',
                  generation='7359163', archiveSHA256='a'*64, sourceSHA256=FIRST_RUNTIME)
    return {**record, **patch}


def check(**patch):
    return assess(PREFIX + json.dumps(sample(**patch)), FIRST_RUNTIME)


class MemoryReceipt(unittest.TestCase):
    def test_success_is_redacted_and_never_a_release(self):
        report = check()
        self.assertEqual(report['status'],'OPERATOR_REPORTED_RESTORE')
        self.assertFalse(report['independentlyVerified'] or report['releaseAuthorized'])
        self.assertEqual(report['cleanup'],'NONE_REPORTED')
        for k in ('workspace','generation','archiveSHA256'):
            self.assertNotIn(sample()[k],json.dumps(report))
        reverse = dict(reversed(list(sample().items())))
        self.assertEqual(assess(PREFIX + json.dumps(reverse), FIRST_RUNTIME),report)

    def test_changed_source_or_incomplete_removal_holds(self):
        self.assertEqual(check(sourceSHA256='b'*64)['status'],'HOLD')
        entry = dict(target='writer',expiresUTC='2026-12-25T02:55:00Z', removed=False)
        self.assertEqual(check(temporaryDelegation=[entry])['cleanup'],'REVIEW_REQUIRED')
        self.assertEqual(check(temporaryDelegation=[entry])['status'],'HOLD')
        entry['removed']=True
        self.assertEqual(check(temporaryDelegation=[entry])['cleanup'],'REMOVAL_REPORTED')
        with self.assertRaises(ValueError):
            check(temporaryDelegation=[entry,entry])

    def test_pre_data_reader_stop_is_not_a_restore_or_proof_of_cancellation(self):
        data=dict(stage='reader-authorization', live=False, dataAttempted=False, addedBinding=False,
                  createdReader=True, createdMintRole=True, releaseAuthorized=False,
                  temporaryDelegation=[dict(target='writer',expiresUTC='2026-12-25T00:00:00Z',removed=True)])
        report=assess(PREFIX+json.dumps(data),FIRST_RUNTIME)
        self.assertEqual(report['status'],'HOLD')
        self.assertNotIn('stopReason',report)
        self.assertEqual(report['cleanup'],'REMOVAL_REPORTED')
        for invalid in [dict(data,stopReason='private'),dict(data,stopReason='reader-state-changed'),
                        sample(stopReason='empty-response')]:
            with self.assertRaises(ValueError):
                assess(PREFIX+json.dumps(invalid),FIRST_RUNTIME)

    def test_incomplete_runs_cannot_pass(self):
        data=dict(stage='confirmation', live=False, dataAttempted=False, addedBinding=False,
                  createdReader=False,releaseAuthorized=False)
        self.assertEqual(assess(PREFIX+json.dumps(data),FIRST_RUNTIME)['status'],'HOLD')
        data.update(stage='synthetic-restore',workspace=sample()['workspace'],dataAttempted=True)
        self.assertTrue(assess(PREFIX+json.dumps(data),FIRST_RUNTIME)['dataAttempted'])
        self.assertEqual(assess(PREFIX+json.dumps(data),FIRST_RUNTIME)['status'],'HOLD')

    def test_strict_types_required_fields_and_values(self):
        for patch in (dict(runs=True),dict(readings=2),dict(corrections=0),dict(releaseAuthorized=True),
                      dict(paused=1),dict(restored=False),dict(scientificStatus='VERIFIED'),dict(dataAttempted=False),
                      dict(live=False),dict(workspace='production'),dict(generation='0'),dict(archiveSHA256='bad'),
                      dict(extra='private'),dict(addedBinding=False)):
            with self.subTest(keys=list(patch)), self.assertRaises(ValueError):
                check(**patch)
        for k in sample():
            data=sample()
            del data[k]
            with self.assertRaises((KeyError,ValueError)):
                assess(PREFIX+json.dumps(data),FIRST_RUNTIME)

    def test_malformed_console_or_inventory_never_echoed(self):
        for text in ('', 'TITAL-CHECK {}',PREFIX+'{"stage":"x","stage":"complete"}',
                     PREFIX+json.dumps(sample())+'\nprivate',PREFIX+json.dumps(sample(private='private'))):
            result=subprocess.run([sys.executable,str(Path(__file__).with_name('memory_receipt.py'))],
                                  input=text,capture_output=True,text=True)
            self.assertEqual(result.returncode,2)
            self.assertNotIn('private',result.stdout+result.stderr)
            self.assertEqual(json.loads(result.stdout)['status'],'INVALID_OR_MISSING')


    def test_local_copies_private_distinct_and_exact(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(Path,'home',return_value=Path(folder)):
            line=PREFIX+json.dumps(sample(sourceSHA256=op.SOURCE))
            first=save_local(line,op.SOURCE)
            second=save_local(line,op.SOURCE)
            self.assertNotEqual(first, second)
            self.assertEqual(first.stat().st_mode & 0o777,0o600)
            self.assertEqual(first.read_text(),line+'\n')
            self.assertEqual(assess(first.read_text(),FIRST_RUNTIME)['status'],'HOLD')
            self.assertEqual(assess(first.read_text(),op.SOURCE)['status'],'OPERATOR_REPORTED_RESTORE')
            with self.assertRaises(ValueError):
                save_local(PREFIX+json.dumps(sample(private='never')),op.SOURCE)
            with patch('memory_receipt.os.fsync', side_effect=OSError()),self.assertRaises(OSError):
                save_local(line,op.SOURCE)
            self.assertEqual(set(Path(folder).iterdir()),{first,second})

    def test_receipt_write_failure_does_not_repeat_probe(self):
        def simulate(consent, _):
            consent(False,False)
            return sample(sourceSHA256=op.SOURCE)
        with patch.object(op,'execute',side_effect=simulate) as run, patch.object(op,'confirm',return_value=True), \
             patch.object(op,'save_local',side_effect=OSError('private-error')), \
             redirect_stdout(io.StringIO()) as out, redirect_stderr(io.StringIO()) as err:
            self.assertEqual(op.main(),0)
            run.assert_called_once()
            self.assertEqual(assess(out.getvalue(),op.SOURCE)['status'],'OPERATOR_REPORTED_RESTORE')
            self.assertIn('Do not repeat',err.getvalue())
            self.assertNotIn('private-error',err.getvalue())

    def test_partial_copy_retained_but_cancel_and_unknown_fields_never_saved(self):
        data=dict(stage='confirmation',live=False,dataAttempted=False,addedBinding=False,
                  createdReader=False,releaseAuthorized=False)
        with patch.object(op,'save_local') as save, redirect_stdout(io.StringIO()) as out, \
             redirect_stderr(io.StringIO()) as err:
            self.assertEqual(op.report_outcome(data,False),2)
            self.assertEqual(op.report_outcome(sample(extra='private-error'),True),2)
            self.assertNotIn('private-error',out.getvalue()+err.getvalue())
            save.assert_not_called()
            data.update(stage='synthetic-restore',dataAttempted=True,workspace=sample()['workspace'])
            self.assertEqual(op.report_outcome(data,True),2)
            save.assert_called_once()
            self.assertTrue(assess(save.call_args.args[0],op.SOURCE)['dataAttempted'])


if __name__ == '__main__':
    unittest.main()
