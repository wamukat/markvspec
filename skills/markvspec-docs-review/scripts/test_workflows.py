import unittest

from workflows import compare, page_sets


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

    def test_unpaired(self):
        new = dict(locale='ja', page='guide/new', reader='B', type='recipe', goal='edit',
                   precondition='file', success='saved', tasks=['q']*5, key=['a']*5)
        self.assertEqual(page_sets({'start'}, [new]),
                         {'ja': {'start', 'guide/new'}, 'en': {'start'}})
        for bad in (dict(new, page='start'), dict(new, key=[]), dict(new, locale='')):
            with self.assertRaises(ValueError):
                page_sets({'start'}, [bad])

    def test_published_menu_and_archive(self):
        import tempfile
        from pathlib import Path
        from workflows import japanese_inventory, cli_example
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name in ['manual/index', 'reference/index', 'concepts/index', 'guide/history']:
                p = root / (name + '.md')
                p.parent.mkdir()
                p.write_text('# Test')
            active = {'manual/index', 'reference/index', 'concepts/index'}
            menu = {'入口': ['index','concepts/index'], '調べる': ['reference/index']}
            self.assertEqual(japanese_inventory(root, menu, active), active)
            for wrong in [dict(menu, old=['guide/history']), dict(menu, twice=['index']), {'A':['index']}]:
                with self.assertRaises(ValueError):
                    japanese_inventory(root, wrong, active)
            with self.assertRaises(ValueError):
                japanese_inventory(root, menu, active - {'manual/index'})
        self.assertTrue(cli_example('ja', 'cli:export pdf', 'markvspec export pdf a --out b'))
        self.assertFalse(cli_example('ja', 'cli:export pdf', '印刷には markvspec export pdf を使う'))

    def test_current_manual_packets(self):
        import tempfile
        from pathlib import Path
        from prepare import prepare, navigation_sources
        from editions import CURRENT, japanese
        from users import prepare as users
        from order import prepare as order
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp)
            self.assertIn('reference/vscode', japanese()[1])
            for fn in (users, order):
                fn(dest/fn.__module__, ['9ea79329'], ['manual/screen'], current_ja=True)
            prepare(CURRENT, 'ja', dest/'reading', ['9ea79329'], ['manual/index'])
            with self.assertRaises(ValueError):
                prepare(CURRENT, 'ja', dest/'archive', ['9ea79329'], ['reference/cli'])
            titles, files = navigation_sources('9ea79329', 'ja')
            self.assertEqual(len(files), 26)
            self.assertIn('白紙から一画面を作る', titles)
            self.assertNotIn('guide/history', titles)

    def test_practice_must_match_japanese_goal(self):
        from workflows import check_practice
        row = dict(feature='CrossFieldValidations', practice_ja='manual/checks',
                   goal_ja='両方の入力を確認する', evidence_ja='両方が入力済み')
        check_practice(row, 'メールとパスワードの両方が入力済み')
        with self.assertRaises(ValueError):
            check_practice(row, 'パスワードを再入力して一致を確認')
        with self.assertRaises(ValueError):
            check_practice(dict(row, goal_ja=''), '両方が入力済み')
