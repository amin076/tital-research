import json
import unittest
from math import comb
from copy import deepcopy
from shape_audit import DOCS, OUT, audit, decode, summarize


class ShapeAuditTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows,cls.truth=decode((DOCS/'shape-final.jsonl.xz').read_bytes())

    def test_reports(self):
        self.assertEqual(audit(),json.loads(OUT.read_text()))

    def test_matched_allocation_keeps_actual_cost_and_unsuccessful_targets(self):
        panel=json.loads(OUT.read_text())['composition']
        a=panel['allocation']
        self.assertEqual(a['sameSearchCount']['allocations'],comb(42,a['pairSearches']))
        self.assertEqual(a['checks'],panel['policies']['REVISE']['checks'])
        self.assertGreater(a['sameSearchCountAndReadings']['allocations'],1)
        for policy in panel['policies'].values():
            self.assertEqual(sum(policy[k] for k in ['all','empty','mixed','miss']),168)

    def test_unearned_composition(self):
        rows,truth=decode((DOCS/'shape-composition.jsonl.xz').read_bytes())
        row=next(r for r in rows if r['arm']=='REVISE' and r.get('search',{}).get('pairing'))
        row['search']['pairing']['source']='run-41'
        with self.assertRaisesRegex(ValueError,'pairing source'):
            summarize('composition',rows,truth)

    def test_meter_or_budget(self):
        for field,value in [('id','t1'),('value',999),('cost',0)]:
            rows=deepcopy(self.rows)
            next(r for r in rows if 'meter' in r)['meter'][8][field]=value
            with self.assertRaises(ValueError):
                summarize('final',rows,self.truth)

    def test_prior_lesson_or_missing_case(self):
        rows=deepcopy(self.rows)
        next(r for r in rows if r.get('lessons'))['lessons'][0]['source']='run-42'
        with self.assertRaisesRegex(ValueError,'prior history'):
            summarize('final',rows,self.truth)
        with self.assertRaises(ValueError):
            summarize('final',self.rows[:-1],self.truth)

    def test_discarded_survivor_or_refit(self):
        for field,value in [('remaining',[]),('forecast','a'*64)]:
            rows=deepcopy(self.rows)
            rows[1][field]=value
            with self.assertRaises(ValueError):
                summarize('final',rows,self.truth)

    def test_no_relabeling_or_unearned_search(self):
        with self.assertRaisesRegex(ValueError,'answers'):
            summarize('final',self.rows,[[0]*4]+self.truth[1:])
        rows=deepcopy(self.rows)
        next(r for r in rows if r.get('search',{}).get('recovery'))['search']['recovery']=None
        with self.assertRaisesRegex(ValueError,'unjustified'):
            summarize('final',rows,self.truth)


if __name__=='__main__':
    unittest.main()
