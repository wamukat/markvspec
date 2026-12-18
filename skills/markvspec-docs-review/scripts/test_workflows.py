import unittest

from workflows import compare


def result(value):
    return {'en-layout': {'route': 'Guide → Layout', 'checks': [1, value, 1, 1, 1],
                          'evidence': ['entry', 'files', 'edit', 'view', 'effect']}}


class WorkflowChecks(unittest.TestCase):
    def test_recovery(self):
        self.assertEqual(compare([result(0), result(1)]), [])

    def test_failure_and_applicability(self):
        for final in (None, 0):
            self.assertEqual(compare([result(1), result(1), result(final)]),
                             [('en-layout', 2, [1, 1], final)])

    def test_missing_or_invalid(self):
        empty = result(1)
        empty['en-layout']['evidence'][3] = ' '
        for candidate in ({}, result(2), result(True), empty):
            with self.assertRaises(ValueError):
                compare([result(1), candidate])
