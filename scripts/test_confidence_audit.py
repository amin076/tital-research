import json
import unittest
from pathlib import Path
from confidence_audit import audit, calibrate, decision, metrics, panel, uncertainty


class ResponseConfidence(unittest.TestCase):
    def test_frozen_calibration_and_every_delayed_outcome(self):
        report=audit()
        self.assertEqual(report,json.loads((Path(__file__).resolve().parents[1]/
                                          'docs/confidence-results.json').read_text()))
        result=report['evaluation']
        self.assertEqual(result['costs']['challenges']+result['costs']['reservedOnly'],480)
        self.assertEqual(result['overall']['targets'],960)
        self.assertEqual(result['novel']['targets'],192)
        self.assertEqual(result['familiar']['targets'],768)
        self.assertEqual(len(result['priorErrors']),result['overall']['prior']['wrong'])

    def test_grouped_replay_and_frozen_folds(self):
        from confidence_followup import audit as followup
        report=followup()
        self.assertEqual(report,json.loads((Path(__file__).resolve().parents[1]/
                                          'docs/confidence-followup.json').read_text()))
        self.assertEqual(sum(report['adjustment']['counts']),220)
        original,grouped=report['results']['first'],report['results']['grouped']
        self.assertEqual(original['overall']['prior'],grouped['overall']['prior'])
        self.assertEqual(original['overall']['allAgreements'],grouped['overall']['allAgreements'])

    def test_ranking_can_flatten_but_never_invert(self):
        from confidence_recalibration import link
        self.assertEqual(link([(3.,0),(-3.,1)]*3),[0.,0.])

    def test_never_succeed_by_silence_and_keep_empty_targets_in_coverage(self):
        rows=[dict(prior=True,now=False,correct=v,agreement=True,p=.9,empty=False)
              for v in (True,True,False)]
        rows.append(dict(prior=False,now=False,correct=False,agreement=False,p=None,empty=True))
        m=metrics(rows,.8)
        self.assertEqual(m['prior']['coverage'],.75)
        self.assertEqual(m['correctLost'],2)
        self.assertEqual(m['caught'],1)
        self.assertIsNone(m['screened']['risk'])
        self.assertFalse(decision(m)['promising'])

    def test_ece_brier_and_missing_series(self):
        quality=calibrate([0,.25,.25,1],[False,True,False,True])
        self.assertAlmostEqual(quality['ece'],.125)
        self.assertAlmostEqual(quality['brier'],.15625)
        with self.assertRaises((AssertionError, ValueError)):
            uncertainty([],.5)

    def test_reserves_never_reuse_an_executed_probe(self):
        meter=[dict(id='f'+str(i)) for i in range(8)]
        self.assertEqual([r['id'] for r in panel.reserves(0,meter)],['p0','p1'])
        meter.append(dict(id='p0'))
        self.assertEqual([r['id'] for r in panel.reserves(0,meter)],['p1'])
        self.assertEqual(panel.reserves(0,meter+[dict(id='p2')]),[])


if __name__=='__main__':
    unittest.main()
