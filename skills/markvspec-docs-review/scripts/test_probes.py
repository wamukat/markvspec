import unittest

from probes import FIELDS, compare


def plan(scope='change'):
    return dict(scope=scope, **{kind: {'sample': {'ja': '課題', 'en': 'Task'}}
                               for kind in FIELDS})


def record(revision='HEAD'):
    data = {'revision': revision}
    for kind, fields in FIELDS.items():
        for lang in ('ja', 'en'):
            data[f'{kind}/sample/{lang}'] = dict(
                artifact='evidence.html', **{field: [1, 'observation'] for field in fields})
    return data


class ProbeChecks(unittest.TestCase):
    def test_recovery_and_regression(self):
        old, bad, new = record('base'), record('previous'), record()
        bad['review/sample/ja']['reject'][0] = 0
        self.assertEqual(compare(plan(), [old, bad, new]), [])
        self.assertEqual(compare(plan(), [old, bad]), [('review/sample/ja', 'reject', [1, 0])])
        new['repeat/sample/en']['failure'][0] = 0
        self.assertEqual(compare(plan(), [old, bad, new]), [('repeat/sample/en', 'failure', [1, 1, 0])])

    def test_search_is_judged_by_task_not_rank(self):
        r = record()
        r['search/sample/en']['goal'] = [1, 'Rank 5, reached correct procedure via result 2']
        self.assertEqual(compare(plan(), [r]), [])
        r['search/sample/en']['goal'] = [0, 'First hit omitted the required step']
        self.assertTrue(compare(plan(), [r]))

    def test_exclusions_and_full_scope(self):
        p, r = plan('change'), record()
        p['search'] = 'Routine edit'
        p['review']['sample']['ja'] = {'skip': 'English only'}
        for key in ['search/sample/en', 'search/sample/ja', 'review/sample/ja']:
            del r[key]
        self.assertEqual(compare(p, [r]), [])
        for scope in ('audit', 'release'):
            p['scope'] = scope
            with self.assertRaises(ValueError):
                compare(p, [r])

    def test_full_search_coverage(self):
        for scope in ('audit', 'release'):
            p, r = plan(scope), record()
            with self.assertRaises(ValueError):
                compare(p, [r])
            for topic in ('states', 'templates', 'scenarios', 'validation', 'history', 'preview'):
                p['search'][topic] = p['search']['sample']
                for lang in ('ja', 'en'):
                    r[f'search/{topic}/{lang}'] = r[f'search/sample/{lang}']
            self.assertEqual(compare(p, [r]), [])
            del r['search/history/ja']
            with self.assertRaises(ValueError):
                compare(p, [r])

    def test_missing_evidence(self):
        for value in ([True, 'observed'], [1, ' '], [1], None):
            r = record()
            r['repeat/sample/ja']['inputs'] = value
            with self.assertRaises(ValueError):
                compare(plan(), [r, record()])
        for key in ('review/sample/en', 'search/sample/ja', 'revision'):
            r = record()
            del r[key]
            with self.assertRaises(ValueError):
                compare(plan(), [r])
        for key in ('review', 'repeat', 'search'):
            p = plan()
            del p[key]
            with self.assertRaises(ValueError):
                compare(p, [record()])

    def test_single_edition_audit(self):
        from probes import SEARCH_TOPICS, expected
        p = dict(scope='audit', locales=['ja'], review={'a': {'ja':'誤編集'}},
                 repeat={'a': {'ja':'再実行'}}, search={k:{'ja':k} for k in SEARCH_TOPICS})
        self.assertEqual(len(expected(p)), 8)
        p['search'].pop('states')
        with self.assertRaises(ValueError):
            expected(p)
        p['scope'] = 'release'
        p['locales'] = []
        with self.assertRaises(ValueError):
            expected(p)
