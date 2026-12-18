import unittest
from unittest.mock import patch
from chapters import material


class ChapterTrial(unittest.TestCase):
    @patch('chapters.source_menu', return_value={'group': ['index', 'read']})
    @patch('chapters.git')
    def test_keep_author_examples_across_controls(self, git, menu):
        example = '# Read\n<!-- markvspec-coverage:page -->\n```text\n<!-- memo -->\n<!--\nnotes\n-->\n```'
        git.side_effect = lambda *args: example if args[-1].endswith('read.md') else '# Start\n'
        full = list(material('HEAD', [], None))
        merged = list(material('HEAD', [], ('manual/read', 'manual/index')))
        self.assertEqual(len(full), 2)
        self.assertEqual(len(merged), 1)
        for body in [full[1], merged[0]]:
            self.assertNotIn('markvspec-coverage', body)
            self.assertIn('<!-- memo -->\n<!--\nnotes\n-->', body)
        self.assertEqual(list(material('HEAD', ['manual/read'], None)), ['# Start\n'])
        with self.assertRaises(KeyError):
            list(material('HEAD', ['manual/unknown'], None))
