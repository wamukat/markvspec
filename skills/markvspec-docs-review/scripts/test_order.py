import json
import tempfile
import unittest
from pathlib import Path
from order import flags, prepare, report, read, save, ROLES


class OrderTest(unittest.TestCase):
    def test_flags(self):
        self.assertEqual(flags([4,3,4,3], []), [])
        self.assertEqual(flags([3,4,4,4], [[4,4,4,4]]), ['低下'])
        self.assertEqual(flags([None,3,3,3], []), ['適用割れ'])
        self.assertCountEqual(flags([1,3,3,3], []), ['低点','評価差'])
        self.assertEqual(flags([None]*4, [[3]*4]), ['適用変更'])

    def test_menu_only_and_exceptions(self):
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp)/'order'
            prepare(d, ['81f3a7d^','81f3a7d'], ['reference/layout','reference/limitations','guide/markdown-model'])
            key = read(d/'key.json')
            self.assertTrue(report(d))
            decisions = {}
            for role in ROLES:
                with (d/role/'result.jsonl').open('w') as f:
                    for group in key['groups']:
                        sources = []
                        for uid in group['ids']:
                            doc = (d/role/(uid+'.md')).read_text().split('\n-----\n')[1]
                            sources.append(doc)
                            row = dict(id=uid)
                            for axis in group['axes']:
                                rating = 3
                                why = '途中での操作を特定できる'
                                if group['name']=='reference/layout' and axis=='opening':
                                    rating, why = 1, '配置の定義より非表示時の対処が先'
                                    decisions[uid+'-'+axis] = '再確認記録のテスト'
                                if group['name']=='reference/limitations':
                                    why = '制限事項を症状から探せる'
                                if group['name']=='guide/markdown-model':
                                    why = '消失を防ぐ警告は置換前に必要'
                                row[axis] = [rating, doc.strip().splitlines()[0], why]
                            print(json.dumps(row), file=f)
                        if group['name']=='@site':
                            self.assertNotEqual(*sources)
                        if group['name']=='reference/layout':
                            self.assertEqual(*sources)
            self.assertTrue(report(d))
            save(d/'decisions.json', decisions)
            self.assertFalse(report(d))
            self.assertTrue((d/'order.html').exists())
            self.assertTrue((d/'order.csv').exists())


if __name__ == '__main__':
    unittest.main()
