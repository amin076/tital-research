"""Offline verification. No evaluation engine or network required."""
from copy import deepcopy
import json
import lzma
import unittest
from evidence_compare import TRACE, REPORT, audit, panel, receipt, digest


class LinkedEvidenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data=json.loads(lzma.decompress(TRACE.read_bytes()))
        cls.case=panel()[0]
        cls.r=cls.data['runs']['final'][cls.case['id']]

    def test_frozen_development_receipt(self):
        report=receipt()
        self.assertEqual(report,json.loads(REPORT.read_bytes()))
        self.assertTrue(report['developmentOnly'])
        self.assertEqual(len(report['initialExcerptProbeMisses']),14)
        for name,expected in [('prior',55),('next',97),('final',102)]:
            summary=report['arms'][name]['groups']['all']
            self.assertEqual((summary['positive'],summary['controls'],summary['both']),(102,6,expected))
        self.assertEqual(report['arms']['prior']['groups']['all']['lostSpans'],
                         dict(passage=16,execution=8,excerpt=39))
        self.assertEqual(report['regressions']['next']['complement'],['d106'])
        self.assertEqual(report['regressions']['final'],dict(support=[],complement=[]))
        final=report['arms']['final']['groups']['all']
        self.assertEqual(final['correctAbstentions'],6)
        self.assertEqual(sum(final[k] for k in ('noise','forbidden','extraQuotes','uncited')),0)

    def test_does_not_promote_a_finding(self):
        for key,value in [('verdict','SUPPORTED'),('confidence','HIGH'),('humanStatus','APPROVED')]:
            r=deepcopy(self.r)
            r['findings'][0][key]=value
            with self.assertRaisesRegex(ValueError,'review'):
                audit(self.case,r,'final')

    def test_detects_an_altered_citation_or_excerpt(self):
        r=deepcopy(self.r)
        r['findings'][0]['citations'][0]['sha256']=digest('another document')
        with self.assertRaisesRegex(ValueError,'snapshot digest'):
            audit(self.case,r,'final')
        r=deepcopy(self.r)
        next(s for s in r['selections'] if s['excerpts'])['excerpts'][0]+=' [not in document]'
        with self.assertRaisesRegex(ValueError,'unverified excerpt'):
            audit(self.case,r,'final')

    def test_enforces_limits_even_for_correct_answers(self):
        for key in ('modelAttempts','modelCost','networkAttempts','modelCalls'):
            with self.assertRaisesRegex(ValueError,'runtime'):
                audit(self.case,{**self.r,key:1},'final')
        for field,value in [('selectedText','x'*18001),('excerpts',['x']*3)]:
            r=deepcopy(self.r)
            r['selections'][0][field]=value
            with self.assertRaisesRegex(ValueError,'selection limits'):
                audit(self.case,r,'final')


if __name__=='__main__':
    unittest.main()
