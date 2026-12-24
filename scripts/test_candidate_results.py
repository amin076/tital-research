"""Check both archived developer comparisons without calling a forecaster."""
import json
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


if __name__=='__main__':
    unittest.main()
