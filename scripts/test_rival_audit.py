"""Regression tests on exposed development runs, no new experiments."""
import json
import unittest
from copy import deepcopy
from rival_audit import REPORT, TRACE, check_case, classes, labels, summary, unpack


class RivalReceiptTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data=TRACE.read_bytes()
        cls.first=[x[0] for x in unpack(cls.data)[0]]

    def test_scores_and_independent_design_audit(self):
        r=summary(self.data)
        self.assertEqual(r,json.loads(REPORT.read_bytes()))
        self.assertEqual(r['before']['outcomes'],dict(all=39,mixed=155,miss=22))
        self.assertEqual(r['after']['outcomes'],dict(all=86,mixed=77,miss=20,empty=33))
        self.assertEqual((r['before']['units'],r['after']['units']),(216,357))
        self.assertEqual(r['transitions']['all -> empty'],2)
        self.assertEqual(r['transitions']['mixed -> miss'],10)

    def test_partial_match_and_empty_roster_cannot_pass(self):
        self.assertEqual(classes([], [2]),['empty'])
        self.assertEqual(classes([{'t0':1},{'t0':2}],[2]),['mixed'])
        self.assertEqual(classes([{'t0':1}],[2]),['miss'])

    def test_changed_or_hidden_measurement_cannot_enter_the_score(self):
        for key,value in [('observationId','t0'),('cost',0),('experimentSHA256','0'*64)]:
            altered=deepcopy(self.first)
            altered[3]['receipt']['receipt'][key]=value
            with self.assertRaisesRegex(ValueError,'probe receipt'):
                check_case(altered,labels()[0],False)

    def test_selective_removal_is_detected(self):
        altered=deepcopy(self.first)
        altered[3]['after']['remaining']=[]
        with self.assertRaisesRegex(ValueError,'post-hoc'):
            check_case(altered,labels()[0],False)


if __name__=='__main__':
    unittest.main()
