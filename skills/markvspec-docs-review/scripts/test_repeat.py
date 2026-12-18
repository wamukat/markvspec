import unittest
from repeat import compare, unique


class RepeatedReview(unittest.TestCase):
    def test_consistent_error_is_not_validity(self):
        report = compare({"act": "M", "note": "P"},
                         [{"act": "P", "note": "P"}, {"act": "P", "note": "P"}])
        self.assertEqual((report["unanimous"], report["matched"], report["judgments"]), (2, 2, 4))

    def test_disagreement(self):
        report = compare({"old": "移行"}, [{"old": "移行"}, {"old": "該当なし"}])
        self.assertEqual((report["unanimous"], report["matched"]), (0, 1))

    def test_invalid(self):
        for runs in [[{}], [{}, {}], [{"a": " "}, {"a": "M"}]]:
            with self.assertRaises(ValueError):
                compare({"a": "M"}, runs)
        with self.assertRaises(ValueError):
            unique([("a", "x"), ("a", "y")])
