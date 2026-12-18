import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from reading import step


class ReadingTest(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.source = self.root / 'packets.json'
        self.source.write_text(json.dumps({'1': ['intro', 'end'], '2': ['a', 'b', 'c']}))

    def test_reveal_and_recheck(self):
        self.assertEqual(step(self.root), {'1': 'intro', '2': 'a'})
        self.assertEqual(step(self.root, {'1': 'one', '2': 'two'}), {'1': 'end', '2': 'b'})
        self.assertEqual(step(self.root, {'1': 'done', '2': 'next'}), {'2': 'c'})
        seal = step(self.root, {'2': 'final'})
        self.assertEqual(step(self.root), seal)
        with self.assertRaises(ValueError):
            step(self.root, {'2': 'override'})
        final = self.root / '2.json'
        final.write_text(final.read_text().replace('final', 'edited'))
        self.assertNotEqual(step(self.root), seal)

    def test_partial_or_blank_cannot_unlock(self):
        for answers in ({'1': 'one'}, {'1': 'one', '2': '  '}):
            with self.assertRaises(ValueError):
                step(self.root, answers)
        self.assertFalse((self.root / '0.json').exists())

    def test_changed_source_or_earlier_answer(self):
        step(self.root, {'1': 'one', '2': 'two'})
        step(self.root, {'1': 'done', '2': 'next'})
        for path in (self.source, self.root / '0.json'):
            old = path.read_text()
            path.write_text(old.replace('one', 'edit').replace('intro', 'other'))
            with self.assertRaises(ValueError):
                step(self.root)
            path.write_text(old)

    def test_no_single_dump(self):
        for data in ({"1": ["everything"]}, {"1": "everything"}, ["intro", "end"]):
            self.source.write_text(json.dumps(data))
            with self.assertRaises(ValueError):
                step(self.root)
