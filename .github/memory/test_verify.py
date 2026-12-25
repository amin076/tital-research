"""Exercise the pinned imports and mocked storage flow without cloud credentials."""
import io
import json
import sys
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))
import verify as ci


class Verification(unittest.TestCase):
    def test_pinned_runtime_imports(self):
        self.assertTrue(ci.check_checkout())

    def setUp(self):
        self.stdout = io.StringIO()
        self.enterContext(redirect_stdout(self.stdout))
        self.request = self.enterContext(patch.object(ci, "request"))
        self.probe = self.enterContext(patch.object(ci.operator, "run_probe"))
        self.ready = self.enterContext(patch.object(ci.operator, "reader_ready", return_value=True))

    def exercise(self, replies):
        self.request.side_effect = replies
        with patch.object(ci, "check_checkout", return_value=True):
            result = ci.verify("synthetic-cd")
        output = json.dumps(result) + self.stdout.getvalue()
        for value in ("synthetic-", "private-error", ci.SPACE, "iam.gserviceaccount.com"):
            self.assertNotIn(value, output.replace("synthetic-restore", "restore"))
        self.assertFalse(result["releaseAuthorized"] or result["iamChanged"])
        return result

    @staticmethod
    def grants():
        return [(200, b'{"accessToken":"synthetic-writer"}'), (200, b'{"accessToken":"synthetic-reader"}')]

    def test_both_denials_are_visible_without_writes(self):
        result = self.exercise([(403, b'private-error iam.serviceAccounts.getAccessToken')] * 2)
        self.assertEqual((result["writer"], result["reader"]), ("getAccessToken-denied",) * 2)
        self.assertFalse(result["live"] or result["dataAttempted"])
        self.probe.assert_not_called()
        self.ready.assert_not_called()

    def test_missing_reader_shared_identity_and_denied_storage_stop(self):
        for reply in [(403, b"private-error"), self.grants()[0]]:
            result = self.exercise([self.grants()[0], reply])
            self.assertEqual(result["stage"], "identity")
            self.assertFalse(result["dataAttempted"])
        self.ready.return_value = False
        result = self.exercise(self.grants())
        self.assertEqual(result["reader"], "storage-read-denied")
        self.probe.assert_not_called()

    def test_existing_or_unknown_workspace_never_starts(self):
        for code in (200, 401, 403, 429, 503):
            result = self.exercise(self.grants() + [(code, b"")])
            self.assertFalse(result["live"] or result["dataAttempted"])
        self.probe.assert_not_called()

    def test_timeout_is_an_attempt_and_never_retried(self):
        self.probe.side_effect = TimeoutError("private-error")
        result = self.exercise(self.grants() + [(404, b"")])
        self.assertTrue(result["dataAttempted"])
        self.assertFalse(result["live"])
        self.probe.assert_called_once()

    def test_isolated_restore_only_returns_aggregate_evidence(self):
        self.probe.return_value = dict(runs=1, readings=1, corrections=2, paused=True, restored=True,
                                       workspace=ci.SPACE, generation="123", archiveSHA256="a" * 64)
        result = self.exercise(self.grants() + [(404, b"")])
        self.assertTrue(result["live"] and result["dataAttempted"] and result["restored"])
        self.probe.assert_called_once_with(ci.SPACE, "synthetic-writer", "synthetic-reader")
        self.assertNotIn("archiveSHA256", result)
        writer, reader, path = self.request.call_args_list
        self.assertIn(ci.operator.WORKER, writer.args[1])
        self.assertIn(ci.operator.READER, reader.args[1])
        self.assertEqual(reader.args[3], {"lifetime": "600s",
            "scope": ["https://www.googleapis.com/auth/devstorage.read_only"]})
        self.assertIn("/databases/research-memory/documents/generalDirectors/" + ci.SPACE, path.args[1])


if __name__ == "__main__":
    unittest.main()
