import unittest
import peak_reuse
from copy import deepcopy
import json
from peak_audit import DOCS,OUT,audit,block,decode,peak_panel,peak_mixed


class PeakAuditTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows,cls.answers=decode((DOCS/'peaks-0.jsonl.xz').read_bytes())

    def test_result(self):
        self.assertEqual(audit(),json.loads(OUT.read_bytes()))

    def test_hidden_target_or_missing_case(self):
        with self.assertRaisesRegex(ValueError,'answer'):
            block(peak_panel,0,self.rows,[[10]*4]+self.answers[1:])
        with self.assertRaisesRegex(ValueError,'missing record'):
            block(peak_panel,0,self.rows[:-1],self.answers)

    def test_unearned_budget(self):
        for field in ['spent','left','remaining','used']:
            rows=deepcopy(self.rows)
            p=next(r['search']['peak'] for r in rows if r['arm']=='HISTORY' and not r['stage'])
            p['allocation'][field]=99
            with self.assertRaisesRegex(ValueError,'budget|unearned'):
                block(peak_panel,0,rows,self.answers)

    def test_wrong_history_or_perturbed_fit(self):
        rows=deepcopy(self.rows)
        next(r for r in rows if r.get('lessons'))['lessons'][0]['peak']['turns']=99
        with self.assertRaisesRegex(ValueError,'memory'):
            block(peak_panel,0,rows,self.answers)
        rows=deepcopy(self.rows)
        next(r for r in rows if 'meter' in r)['meter'][0]['value']=22
        with self.assertRaisesRegex(ValueError,'meter'):
            block(peak_panel,0,rows,self.answers)

    def test_relabelled_agreement(self):
        rows=deepcopy(self.rows)
        next(r for r in rows if 'ranges' in r)['ranges'][0]['reason']='UNKNOWN'
        with self.assertRaisesRegex(ValueError,'interval'):
            block(peak_panel,0,rows,self.answers)

    def test_transfer_rejects_unearned_geometry(self):
        rows,answers=decode((DOCS/'reuse-0.jsonl.xz').read_bytes())
        r=next(r for r in rows if r['arm']=='SURVIVORS' and not r['stage']
               and r['search']['peak'].get('replay',{}).get('borrowed'))
        r['search']['peak']['replay']['templates'][0]['source']='future'
        with self.assertRaisesRegex(ValueError,'template source'):
            block(peak_reuse,0,rows,answers)

    def test_equal_projection_budgets_do_not_imply_equal_realized_cost(self):
        results=json.loads(OUT.read_bytes())['reuse']['results']
        fixed,used=results['GRID'],results['SURVIVORS']
        for k in ['peakTrials','lightTrials','otherTrials','searches']:
            self.assertEqual(fixed[k],used[k])
        self.assertNotEqual(fixed['checks'],used['checks'])
        self.assertEqual(sum(v['targets'] for k,v in used['regimes'].items()
                             if k!='sameRealizedGridAndReuseCost'),240)

    def test_wrong_similarity(self):
        rows,answers=decode((DOCS/'mixed-0.jsonl.xz').read_bytes())
        a=next(r['search']['peak']['allocation'] for r in rows if r['arm']=='MIX_MATCHED'
               and not r['stage'] and r['search']['peak']['allocation']['matches'])
        a['matches'][0]['weight']=42
        with self.assertRaisesRegex(ValueError,'wrong source'):
            block(peak_mixed,0,rows,answers)


if __name__=='__main__':
    unittest.main()
