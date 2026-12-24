"""Independent receipt tests. No candidate fitting or model calls."""
from copy import deepcopy
import json
import unittest
from expansion_audit import TRACE, REPORT, read, summarize, check_profile, NEW


class ExpansionAuditTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data=TRACE.read_bytes()
        cls.profile=[group[1] for group in read(cls.data)[3:]]

    def test_frozen_counts_include_abstentions_and_losses(self):
        report=summarize(self.data)
        self.assertEqual(report,json.loads(REPORT.read_bytes()))
        self.assertTrue(report['developmentOnly'])
        self.assertEqual(len(report['historicalDiagnostics']),11)
        self.assertTrue(all('adaptive' not in r for r in report['historicalDiagnostics']))
        failed=report['exhausted']
        self.assertEqual(failed['profiles'],32)
        self.assertEqual(failed['previous']['targets'],dict(empty=96))
        self.assertEqual(failed['adaptive']['targets'],dict(all=40,mixed=14,miss=3,empty=39))
        self.assertEqual(failed['fixed']['targets'],dict(all=43,mixed=14,miss=6,empty=33))
        self.assertEqual([failed[k]['units'] for k in ('adaptive','fixed')],[51,60])

    def test_rejects_post_measurement_selection(self):
        rows=deepcopy(self.profile)
        rows[-1]['request']['remaining'].append('late')
        with self.assertRaisesRegex(ValueError,'selective removal'):
            check_profile(NEW[1],rows)

    def test_prevents_target_access_and_edited_forecasts(self):
        rows=deepcopy(self.profile)
        rows[0]['truth']=rows[-1]['truth']
        with self.assertRaisesRegex(ValueError,'premature'):
            check_profile(NEW[1],rows)
        rows=deepcopy(self.profile)
        rows[-1]['topic']['protocols']['records'][1]['spec']['hypotheses'][0]['predictions']['t0']=9
        with self.assertRaisesRegex(ValueError,'refitted'):
            check_profile(NEW[1],rows)

    def test_rejects_an_altered_check_or_fixed_comparator(self):
        rows=deepcopy(self.profile)
        rows[-1]['fixed'][0][0]='t0'
        with self.assertRaisesRegex(ValueError,'fixed policy'):
            check_profile(NEW[1],rows)
        rows=deepcopy(self.profile)
        rows[1]['topic']['protocols']['records'][1]['attempts'][0]['receipt']['cost']=0
        with self.assertRaisesRegex(ValueError,'measurement mismatch'):
            check_profile(NEW[1],rows)


if __name__=='__main__':
    unittest.main()
