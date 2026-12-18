import json
from pathlib import Path
import tempfile
import unittest
from users import catalog, prepare, read, report, save, verdict


class UserReview(unittest.TestCase):
    def test_coverage(self):
        self.assertEqual(len(catalog()), 42)

    def test_independent_gates(self):
        self.assertEqual(verdict([None, 2], [], ''), '保留')
        self.assertEqual(verdict([2, 2], [[None, 1]], ''), '保留')
        self.assertEqual(verdict([0, 2], [], 'override'), '修正')
        self.assertEqual(verdict([1, 2], [[2, 1]], 'override'), '修正')
        self.assertEqual(verdict([1, 1], [], ''), '要確認')
        self.assertEqual(verdict([2, 1], [], ''), '要確認')
        self.assertEqual(verdict([2, 1], [], '独立確認で別節と判断'), '確認済')
        self.assertEqual(verdict([2, 2], [[1, 1]], ''), '通過')

    def test_evidence(self):
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp)/'trial'
            prepare(d, ['HEAD'], ['extension'])
            self.assertTrue(report(d))
            uid = read(d/'key.json')['rows'][0]['ids'][0]
            for focus in (1, 2):
                for role in ('reader', 'editor'):
                    vote = dict(id=uid, need=2, focus=focus, quote='MarkVSpec',
                                why='全問正答。開発注意が混在' if focus==1 else '任意の手順が別節')
                    (d/role/'result.jsonl').write_text(json.dumps(vote))
                self.assertEqual(report(d), focus==1)
                self.assertIsNone(read(d/'users.json')[0]['first_delta'])
            with self.assertRaises(ValueError):
                (d/'reader/result.jsonl').write_text(json.dumps(dict(vote, quote='absent-fragment-000')))
                report(d)


if __name__ == '__main__':
    unittest.main()
