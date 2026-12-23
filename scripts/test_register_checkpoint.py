"""The completed register must retain each versioned paper identity.

Review a legitimate revision individually and refresh the digest from the
private catalogue. CI does not require that catalogue or verify reading depth.
"""
import hashlib
import pathlib
import runpy
import unittest

module = runpy.run_path(str(pathlib.Path(__file__).with_name('literature-progress.py')))


class RegisterCheckpoint(unittest.TestCase):
    def test_public_mapping(self):
        records = module["progress"](module["BASE"])["records"]
        self.assertEqual(set(records), set(range(1, 1001)))
        canonical = ''.join(f"{i} {row['paper']}{row['version']}\n" for i, row in records.items())
        self.assertEqual(hashlib.sha256(canonical.encode()).hexdigest(),
                         "d33a8c18e17ef5de08dc8c8af260aa9b0022432336096fb36b0764effb447c58")
