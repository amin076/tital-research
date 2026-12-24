"""Check both archived developer comparisons without calling a forecaster."""
import json
import lzma
from hashlib import sha256
from pathlib import Path
import subprocess
import sys
import unittest


class CandidateDevelopment(unittest.TestCase):
    def test_all_locked_results(self):
        driver=Path(__file__).with_name('candidate-development.py')
        for args,before,after,mixed,empty in [([],10,10,114,6),(['--exact'],12,112,12,12)]:
            score=json.loads(subprocess.check_output([sys.executable,driver,*args]))
            self.assertEqual(score['earlier']['strict'],before)
            candidate=score['candidate']
            self.assertEqual(candidate['strict'],after)
            self.assertEqual(candidate['mixed'],mixed)
            self.assertEqual(candidate['empty'],empty)
            self.assertFalse(candidate['passed'])
            self.assertEqual(after-before,score['gained']-score['lost'])


    def test_development_recomposition(self):
        driver=Path(__file__).with_name('candidate-development.py')
        report=json.loads(subprocess.check_output([sys.executable,driver,'--compose']))
        self.assertEqual([report[k] for k in ('gained','lost')],[49,0])
        for name,strict,outside,empty in [('earlier',54,16,60),('candidate',103,32,0)]:
            self.assertEqual(report[name],dict(strict=strict,outside=outside,control=75,
                                               empty=empty,mixed=7,passed=False))

    def test_no_change_to_existing_predictions_and_preserve_false_agreement(self):
        path=Path(__file__).resolve().parents[1]/'docs'/'composition-development.json.xz'
        raw=path.read_bytes()
        self.assertEqual(sha256(raw).hexdigest(),
                         '49f9fb1acb983d3699d8eedc387ba0b521b5945313185c75d88b1b8536e8af44')
        data=json.loads(lzma.decompress(raw))
        truth=json.loads(data['truth'])['cases']
        fit=json.loads(data['fitting'])
        before,after=[json.loads(data['arms'][k]['forecasts']) for k in ('original','composed')]
        paired={}
        for row,x,b,a in zip(truth,fit,before,after,strict=True):
            if b['predictions']:
                self.assertEqual(b['predictions'],a['predictions'])
            if row['family'] in ('coupled','indistinguishable'):
                paired.setdefault(tuple(x),[]).append((a,row['values'][-1]))
        self.assertEqual(len(paired),4)
        for (first,y),(second,z) in paired.values():
            self.assertEqual(first,second)
            self.assertGreater(abs(y-z),.02)
        family=data['arms']['composed']['score']['byFamily']
        self.assertEqual(family['indistinguishable']['allAgree'],1)
        self.assertEqual(family['coupled']['allAgree'],12)


if __name__=='__main__':
    unittest.main()
