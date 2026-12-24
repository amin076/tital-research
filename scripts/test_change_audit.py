import json
import unittest
from copy import deepcopy
from change_audit import DOCS,OUT,RevisionAudit,audit,block,decode,panel


class ChangeAuditTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows,cls.answers=decode((DOCS/'change-0.jsonl.xz').read_bytes())

    def check(self,rows):
        return block(panel,0,rows,self.answers,revision=RevisionAudit)

    def test_all_saved_results(self):
        self.assertEqual(audit(),json.loads(OUT.read_bytes()))

    def test_hidden_answers_and_missing_terminal(self):
        with self.assertRaisesRegex(ValueError,'answer'):
            block(panel,0,self.rows,[[0]*4]+self.answers[1:],revision=RevisionAudit)
        with self.assertRaisesRegex(ValueError,'missing record'):
            self.check(self.rows[:-1])

    def test_bad_quarantine_and_scope(self):
        for where in ('eligible','state','residual'):
            rows=deepcopy(self.rows)
            start=next(r for r in rows if r['arm']=='ADAPTIVE' and not r['stage']
                       and r['search']['peak']['change']['event']=='POSSIBLE_CHANGE')
            if where=='state':
                end=next(r for r in rows if r['arm']=='ADAPTIVE' and r['index']==start['index'] and not r['plan'])
                end['revision']['state']['version']+=1
            else:
                c=start['search']['peak']['change']
                if where=='residual':
                    c[where][2]+=3
                else:
                    c[where].append('older')
            with self.assertRaisesRegex(ValueError,'signature|borrowed|invalid revision'):
                self.check(rows)

    def test_future_or_wrong_budget(self):
        rows=deepcopy(self.rows)
        next(r for r in rows if r['arm']=='TIMING' and r.get('lessons'))['lessons'][0]['source']='run-42'
        with self.assertRaisesRegex(ValueError,'memory'):
            self.check(rows)
        rows=deepcopy(self.rows)
        next(r for r in rows if r['arm']=='LATE')['search']['peak']['allocation']['left']=4
        with self.assertRaisesRegex(ValueError,'budget ledger'):
            self.check(rows)


if __name__=='__main__':
    unittest.main()
