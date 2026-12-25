"""No gcloud, IAM credentials, cloud data or live API calls in these tests."""
from contextlib import redirect_stdout
import io
import json
import os
import unittest
from unittest.mock import patch, Mock

import cloud_memory_operator as op


class OperatorTests(unittest.TestCase):
    def setUp(self):
        self.account = False
        self.bound = False
        self.changes = []
        self.patch_env = patch.dict(os.environ, {}, clear=False)
        self.patch_env.start()
        self.addCleanup(self.patch_env.stop)
        for key in ('CLOUDSDK_AUTH_IMPERSONATE_SERVICE_ACCOUNT', 'FIRESTORE_EMULATOR_HOST',
                    'CLOUDSDK_AUTH_CREDENTIAL_FILE_OVERRIDE', 'CLOUDSDK_AUTH_ACCESS_TOKEN',
                    'CLOUDSDK_AUTH_ACCESS_TOKEN_FILE', 'NODE_OPTIONS', 'NODE_PATH',
                    'STORAGE_EMULATOR_HOST', 'TITAL_PRODUCTION'):
            os.environ.pop(key, None)
        for target, replacement in [
            ('check_local', Mock(return_value=True)),
            ('inspect', Mock(return_value={k: 'match' for k in op.CHECKS})),
            ('gc', Mock(side_effect=self.gc)),
            ('issue', Mock(side_effect=lambda email: 'fake-' + email.split('@')[0])),
            ('reader_ready', Mock(return_value=True)),
            ('run_probe', Mock(return_value=dict(restored=True))),
        ]:
            active = patch.object(op, target, replacement)
            active.start()
            self.addCleanup(active.stop)
        pause = patch.object(op.time, 'sleep')
        pause.start()
        self.addCleanup(pause.stop)

    def gc(self, *args):
        if args[:3] == ('iam','roles','describe'):
            self.assertEqual(args[3],op.MINT_ID)
            return json.dumps(dict(name=op.MINT_ROLE,stage='GA',includedPermissions=[op.MINT_PERMISSION]))
        if args[:2] == ('iam','service-accounts') and args[2] in ('add-iam-policy-binding','remove-iam-policy-binding'):
            self.assertIn('--role='+op.MINT_ROLE,args)
            self.assertIn(args[3],(op.WORKER,op.READER))
            self.changes.append(args[2].split('-')[0] + ('-worker' if args[3]==op.WORKER else '-reader'))
            return ''
        if args[:3] == ('iam', 'service-accounts', 'list'):
            return json.dumps([dict(email=op.READER, displayName=op.LABEL)] if self.account else [])
        if args[:3] == ('iam', 'service-accounts', 'keys'):
            return '[]'
        if args[:3] == ('iam', 'service-accounts', 'create'):
            self.assertEqual(args[3], op.NAME)
            self.changes.append('create')
            self.account = True
            return ''
        if args[:3] == ('storage', 'buckets', 'add-iam-policy-binding'):
            self.assertIn('--role=roles/storage.objectViewer', args)
            self.assertIn('--member=serviceAccount:' + op.READER, args)
            condition = args[-1]
            self.assertIn("resource.type == 'storage.googleapis.com/Object'", condition)
            self.assertTrue(condition.endswith("/objects/science-lab/science-lab-verify-')"))
            self.assertNotIn(op.WORKER, str(args))
            self.changes.append('bind')
            self.bound = True
            return ''
        if 'get-iam-policy' in args:
            binding = dict(role=op.ROLE, members=[op.MEMBER], condition=dict(expression=op.RULE))
            return json.dumps(dict(bindings=[binding] if args[0] == 'storage' and self.bound else []))
        raise AssertionError('unexpected command')

    def run_operator(self, approved=True):
        result = op.execute(lambda *args: approved)
        self.assertFalse(result['releaseAuthorized'])
        self.assertNotIn('fake-', json.dumps(result))
        return result

    def interactive_resume(self, answers):
        op.issue.side_effect = [PermissionError(), 'fake-worker', PermissionError(), 'fake-reader']
        op.run_probe.return_value = dict(runs=1, readings=1, corrections=2, paused=True, restored=True,
                                         scientificStatus='UNVERIFIED', sourceSHA256=op.SOURCE,
                                         generation='301', archiveSHA256='a'*64)
        with patch.object(op, 'owner_member', return_value='user:test@example.org'), \
             patch('builtins.input',side_effect=answers) as prompts, \
             patch.object(op, 'save_local') as save, redirect_stdout(io.StringIO()) as out:
            status = op.main(resume_reader=True)
        raw=out.getvalue().splitlines()[-1]
        self.assertTrue(raw.startswith(op.RECEIPT_PREFIX))
        self.assertNotIn('fake-',raw)
        self.assertNotIn('@',raw)
        self.assertEqual(save.call_count, int(answers[0]=='VERIFY' and prompts.call_count>0))
        self.assertEqual(op.assess(raw,op.SOURCE)['status']=='OPERATOR_REPORTED_RESTORE',status==0)
        return json.loads(raw[len(op.RECEIPT_PREFIX):]),[call.args[0] for call in prompts.call_args_list]

    def test_resume_asks_separately_reuses_setup_and_stops_on_second_invocation(self):
        self.account = True
        outcome, prompts = self.interactive_resume(['VERIFY','DELEGATE','DELEGATE'])
        self.assertEqual(len(prompts),3)
        self.assertIn('WRITER',prompts[1])
        self.assertIn('READER',prompts[2])
        self.assertEqual(self.changes,['add-worker','remove-worker','add-reader','remove-reader','bind'])
        self.assertEqual([r['target'] for r in outcome['temporaryDelegation']],['writer','reader'])
        self.assertTrue(all(r['removed'] for r in outcome['temporaryDelegation']))
        self.assertFalse(outcome['createdReader'] or outcome.get('createdMintRole'))
        self.assertTrue(outcome['live'] and outcome['addedBinding'])
        self.assertFalse(outcome['releaseAuthorized'])
        again, prompts = self.interactive_resume(['VERIFY'])
        self.assertEqual((again['stopReason'],prompts),('reader-state-changed',[]))
        op.run_probe.assert_called_once()

    def test_resume_reports_missing_second_response_without_adding_storage_access(self):
        self.account = True
        for answer, reason in [('', 'empty-response'), ('fake-unrecognized','unrecognized-response'),
                               (EOFError(),'input-ended'), (KeyboardInterrupt(),'interrupted')]:
            self.changes.clear()
            outcome, prompts = self.interactive_resume(['VERIFY','DELEGATE',answer])
            self.assertEqual(len(prompts),3)
            self.assertEqual(outcome['stage'],'reader-authorization')
            self.assertEqual(outcome['stopReason'],reason)
            self.assertEqual(self.changes,['add-worker','remove-worker'])
            self.assertFalse(outcome['dataAttempted'] or outcome['live'] or outcome['addedBinding'])
            self.assertTrue(outcome['temporaryDelegation'][0]['removed'])
        op.run_probe.assert_not_called()

    def test_resume_missing_reader_or_incompatible_role_stops_before_approval(self):
        outcome, prompts = self.interactive_resume(['VERIFY'])
        self.assertEqual((outcome['stopReason'],prompts),('reader-state-changed',[]))
        self.account=True
        with patch.object(op,'verify_role',side_effect=ValueError()):
            outcome, prompts = self.interactive_resume(['VERIFY'])
        self.assertEqual((outcome['stage'],prompts),('reader-inventory',[]))
        self.assertFalse(self.changes)
        op.issue.assert_not_called()
        op.run_probe.assert_not_called()

    def test_resume_observes_new_bucket_grant_before_attempt(self):
        self.account=True
        with patch.object(op,'has_binding',side_effect=[False,True]):
            outcome, _ = self.interactive_resume(['VERIFY','DELEGATE','DELEGATE'])
        self.assertEqual(outcome['stopReason'],'reader-state-changed')
        self.assertEqual(outcome['stage'],'reader-policy')
        self.assertNotIn('bind',self.changes)
        self.assertFalse(outcome['dataAttempted'])
        op.run_probe.assert_not_called()

    def test_resume_rechecks_existing_role_during_delegation(self):
        self.account=True
        with patch.object(op,'verify_role',side_effect=[None,None,ValueError()]), \
             patch.object(op,'ensure_role') as provision:
            outcome,_=self.interactive_resume(['VERIFY','DELEGATE','DELEGATE'])
        provision.assert_not_called()
        self.assertEqual(outcome['stage'],'reader-authorization')
        self.assertEqual(self.changes,['add-worker','remove-worker'])
        self.assertFalse(outcome['dataAttempted'])
        op.run_probe.assert_not_called()

    def test_approved_once_and_idempotent_setup(self):
        first, second = self.run_operator(), self.run_operator()
        self.assertEqual(self.changes, ['create', 'bind'])
        self.assertTrue(first['live'] and second['live'])
        self.assertNotEqual(first['workspace'], second['workspace'])
        self.assertFalse(second['createdReader'] or second['addedBinding'])
        self.assertEqual(op.run_probe.call_count, 2)

    def test_cancel_before_credential_generation(self):
        self.assertEqual(self.run_operator(False)['stage'], 'confirmation')
        op.issue.assert_not_called()
        self.assertEqual(self.changes, [])

    def test_missing_writer_never_elevates(self):
        op.issue.side_effect = PermissionError('fake-secret')
        self.assertEqual(self.run_operator()['stage'], 'existing-writer-authorization')
        self.assertEqual(self.changes, [])
        op.run_probe.assert_not_called()

    def test_reader_cannot_be_worker_or_key_bearing(self):
        op.issue.side_effect = lambda _: 'identical'
        self.assertEqual(self.run_operator()['stage'], 'reader-authorization')
        with patch.object(op, 'gc', return_value='[{"name":"key"}]'):
            with self.assertRaises(ValueError):
                op.check_reader_identity()
        self.assertEqual(self.changes, ['create'])
        op.run_probe.assert_not_called()

    def test_name_or_role_conflict_stops_before_any_write(self):
        with patch.object(op, 'accounts', return_value=[dict(email=op.READER, displayName='unrelated')]):
            self.assertEqual(self.run_operator()['stage'], 'reader-inventory')
        conflict = json.dumps(dict(bindings=[dict(members=[op.MEMBER], role=op.ROLE)]))
        with patch.object(op, 'accounts', return_value=[]), patch.object(op, 'gc', return_value=conflict):
            self.assertEqual(self.run_operator()['stage'], 'reader-inventory')
        self.assertEqual(self.changes, [])
        op.issue.assert_not_called()

    def test_no_writes_on_unavailable_reader_or_changed_runtime(self):
        op.reader_ready.return_value = False
        self.assertEqual(self.run_operator()['stage'], 'reader-preflight')
        op.reader_ready.return_value = True
        op.check_local.side_effect = [True, False]
        self.assertEqual(self.run_operator()['stage'], 'source-mismatch')
        op.run_probe.assert_not_called()

    def test_never_repeat_partial_data_attempt(self):
        op.run_probe.side_effect = TimeoutError('fake-error')
        result = self.run_operator()
        self.assertFalse(result['live'])
        self.assertTrue(result['dataAttempted'])
        op.run_probe.assert_called_once()

    def test_session_uses_stdin_and_rejects_unbound_or_stale_receipt(self):
        original = RUN_PROBE
        for change in [{}, {'releaseAuthorized': True}, {'sourceSHA256': 'wrong'},
                       {'generation': '0'}, {'restored': False}, {'workspace': 'other'}]:
            result = dict(workspace='fixture', readings=1, runs=1, corrections=2, paused=True,
                          releaseAuthorized=False, scientificStatus='UNVERIFIED', restored=True,
                          archiveSHA256='a'*64, generation='10', sourceSHA256=op.SOURCE)
            result.update(change)
            with patch.object(op.subprocess, 'run', return_value=Mock(stdout=json.dumps(result))) as run:
                if change:
                    with self.assertRaises(ValueError):
                        original('fixture', 'fake-writer', 'fake-reader')
                else:
                    self.assertEqual(original('fixture', 'fake-writer', 'fake-reader'), result)
                self.assertNotIn('fake-', repr(run.call_args.args))
                self.assertNotIn('fake-', repr(run.call_args.kwargs['env']))
                self.assertIn('fake-reader', run.call_args.kwargs['input'])


    def test_owner_must_be_direct_and_approved(self):
        for roles in [[], [dict(role='roles/owner', members=['user:test@example.org'], condition={'x': 1})]]:
            with patch.object(op, 'gc', side_effect=['', 'test@example.org', json.dumps(dict(bindings=roles))]):
                with self.assertRaises(PermissionError):
                    op.owner_member()
        with patch.object(op, 'owner_member', return_value='user:test@example.org'):
            approve = Mock(return_value=False)
            op.issue.side_effect = [FileNotFoundError(), PermissionError()]
            with self.assertRaises(PermissionError):
                op.delegated(op.READER, approve, {}, new=True)
            approve.assert_called_once()
            op.gc.assert_not_called()

    def test_temporary_delegation_exact_removal_on_success_and_failure(self):
        for valid in (True, False):
            report = {}
            op.issue.side_effect = [PermissionError(), 'fake-test' if valid else ValueError()]
            with patch.object(op, 'owner_member', return_value='user:test@example.org'), \
                 patch.object(op, 'ensure_role'), patch.object(op, 'gc') as calls:
                if valid:
                    self.assertEqual(op.delegated(op.WORKER, lambda _: True, report), 'fake-test')
                else:
                    with self.assertRaises(ValueError):
                        op.delegated(op.WORKER, lambda _: True, report)
                add, remove = [c.args for c in calls.call_args_list]
                self.assertEqual(add[2], 'add-iam-policy-binding')
                self.assertEqual(remove[2], 'remove-iam-policy-binding')
                self.assertEqual(add[3:], remove[3:])
                self.assertEqual(add[3], op.WORKER)
                self.assertIn('request.time < timestamp(', add[-1])
                self.assertTrue(report['temporaryDelegation'][0]['removed'])
                self.assertNotIn('@', json.dumps(report))

    def test_never_accept_a_wider_custom_role(self):
        role = dict(name=op.MINT_ROLE, includedPermissions=[op.MINT_PERMISSION, "iam.serviceAccounts.signBlob"],
                    stage='GA')
        with patch.object(op, 'gc', side_effect=[json.dumps([role]), json.dumps(role)]):
            with self.assertRaises(ValueError):
                op.ensure_role({})

    def test_scoped_tokens_only_from_the_expected_endpoint(self):
        with patch.object(op, 'gc', return_value='fake-internal'), \
             patch.object(op.http.client, 'HTTPSConnection') as client:
            connection = client.return_value
            response = connection.getresponse.return_value
            response.status = 200
            response.read.return_value = b'{"accessToken":"fake-scoped"}'
            for email in [op.WORKER, op.READER]:
                self.assertEqual(ISSUE(email), 'fake-scoped')
                self.assertEqual(client.call_args.args, ('iamcredentials.googleapis.com',))
                method, path, body, _ = connection.request.call_args.args
                self.assertEqual((method, path), ('POST', '/v1/projects/-/serviceAccounts/' + email + ':generateAccessToken'))
                data = json.loads(body)
                self.assertEqual(data['lifetime'], '600s')
                self.assertEqual(data['scope'], ['https://www.googleapis.com/auth/' + scope for scope in op.SCOPES[email]])
            response.status = 403
            response.read.return_value = b'{"error":{"message":"disabled"}}'
            with self.assertRaises(ValueError):
                ISSUE(op.WORKER)
            response.read.return_value = b'{"error":{"message":"iam.serviceAccounts.getAccessToken denied"}}'
            with self.assertRaises(PermissionError):
                ISSUE(op.WORKER)


RUN_PROBE = op.run_probe
ISSUE = op.issue
if __name__ == '__main__':
    unittest.main()
