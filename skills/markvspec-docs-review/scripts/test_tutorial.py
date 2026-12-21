"""Synthetic ballots exercise the review tools only, never document quality."""
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import context
import editions
import order
from prepare import prepare
from report import render
from score import ROLES, summarize


CHAPTERS = ['manual/library', 'manual/library-search', 'manual/library-deliver']


def mock_ballots(folder):
    for stage in (folder, folder/'context'):
        if stage != folder:
            context.freeze(folder)
        for role in ROLES:
            ballot = folder/role/stage.relative_to(folder)
            with (ballot/'result.jsonl').open('w') as stream:
                for name in (ballot/'order').read_text().splitlines():
                    uid = Path(name).stem
                    if stage == folder:
                        title = (ballot/name).read_text().split('-----\n', 1)[1].splitlines()[0]
                        row = dict(id=uid, scores=[3]*7, why=['模擬']*7, risk='',
                                   answers=[[1, '模擬', title]]*5)
                    else:
                        row = dict(id=uid, scores=[3]*3, why=['模擬']*3,
                                   motivation=['pass', '模擬', '模擬'])
                    print(json.dumps(row), file=stream)


class TutorialTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)

    def test_current_reports(self):
        menu = editions.menu_pages(json.loads(Path(editions.MENU).read_text()))
        for name, pages in [('full', None), ('library', CHAPTERS), ('single', ['reference/vscode'])]:
            with self.subTest(name=name):
                folder = self.root/name
                prepare(editions.CURRENT, 'ja', folder, ['HEAD'], pages)
                mock_ballots(folder)
                data = summarize(folder)
                self.assertCountEqual(data['results'], pages or menu)
                html = render(data)
                for page, (result,) in data['results'].items():
                    self.assertEqual(result['hits'], [4]*5)
                    if page in CHAPTERS:
                        self.assertIn(page+' / tutorial', html)
                        self.assertEqual(result['total'], 82.5)
        order.prepare(self.root/'sequence', ['HEAD'], CHAPTERS, current_ja=True)

    def test_invalid_catalog(self):
        original = editions.CURRENT.read_text()
        line = next(s for s in original.splitlines(True) if s.startswith('manual/library\t'))
        path = self.root.resolve()/'invalid.tsv'
        invalid = 'Invalid Japanese review'
        cases = [(line.replace('tutorial', 'unknown'), invalid),
                 (line*2, invalid), ('', 'missing Japanese reviews')]
        for replacement, message in cases:
            path.write_text(original.replace(line, replacement))
            with self.subTest(replacement=replacement), patch.object(editions, 'CURRENT', path):
                with patch('prepare.CURRENT', path), self.assertRaisesRegex(ValueError, message):
                    prepare(path, 'ja', self.root/'invalid', ['HEAD'])
        with self.assertRaisesRegex(ValueError, 'Duplicate page'):
            prepare(editions.CURRENT, 'ja', self.root/'duplicate', ['HEAD'], CHAPTERS*2)
