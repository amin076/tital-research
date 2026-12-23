import pathlib
import runpy
import tempfile
import unittest

progress = runpy.run_path(str(pathlib.Path(__file__).with_name('literature-progress.py')))['progress']


class ReviewIndexTests(unittest.TestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        self.folder = pathlib.Path(root.name)
        self.card = "## 4 · [Paper v1](https://arxiv.org/html/2410.12345v1)\nDiscussion.\n"
        (self.folder / 'literature').mkdir()
        self.target = self.folder / 'literature' / 'first.md'
        (self.folder / 'RESUME.md').write_text('## 90-day simulated-clock follow-up', encoding='utf-8')

    def test_supplement_and_dates_do_not_count(self):
        self.target.write_text(self.card + '### Supplemental reading outside the count', encoding='utf-8')
        result = progress(self.folder)
        self.assertEqual(list(result['records']), [4])
        self.assertEqual(result['outstanding'], 999)

    def test_damaged_and_duplicate_rows_are_not_silently_skipped(self):
        for card in [self.card.split('Discussion')[0], self.card.replace('12345v1', '12345'),
                     self.card.replace('12345v1', '12345v0'), self.card + self.card.replace('## 4', '## 9'),
                     self.card + self.card.replace('12345', '12344')]:
            with self.subTest(card=card):
                self.target.write_text(card, encoding='utf-8')
                with self.assertRaises(ValueError):
                    progress(self.folder)


if __name__ == '__main__':
    unittest.main()
