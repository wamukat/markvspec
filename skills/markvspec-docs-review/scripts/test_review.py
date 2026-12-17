"""Run from the repository root with the evaluation commits available."""
import csv
import json
from pathlib import Path
import tempfile
import unittest
from prepare import prepare
from score import summarize,ROLES
from compare import validate,coverage,collect,render
from report import render as detail

config = Path('skills/markvspec-docs-review/references/full/tasks.json')
class Acceptance(unittest.TestCase):
    def setUp(self):
        t=tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.d=Path(t.name)
    def sample(self,lang='ja',versions=('9b1e963','b439f66','11c7c19'),p='guide/actions'):
        d=self.d/lang
        prepare(config,lang,d,versions,[p])
        cfg=json.loads((d/'key.json').read_text())
        for role in ROLES:
            folder=d/role
            with (folder/'result.jsonl').open('w') as f:
                for i,k in enumerate(dict.fromkeys(cfg['pages'][p])):
                    title=(folder/(k+'.md')).read_text().split('-----\n',1)[1].splitlines()[0]
                    yes=[1,'回答',title]
                    a=[yes]*5
                    if i>0:
                        a[2]=[0,'不足','']
                        if role in ('user','technical'):a[0]=[0,'不足','']
                    row=dict(id=k,scores=[3]*7,why=['根拠']*7,answers=a,risk='')
                    print(json.dumps(row,ensure_ascii=False),file=f)
        return d
    def test_intermediate(self):
        folder=self.sample()
        data=summarize(folder)
        seq=data['results']['guide/actions']
        self.assertEqual(seq[0]['total'],82.5)
        self.assertEqual(seq[2]['hits'],[2,4,0,4,4])
        self.assertEqual(seq[2]['total'],73.5)
        self.assertIn('必須問未達',seq[2]['flags'])
        self.assertIn('初版から正答消失 Q1, Q3',seq[2]['flags'])
        self.assertEqual(len(coverage(data)),37)
        validate(data)
        seq[2]['flags']=[]
        with self.assertRaises(ValueError):validate(data)
        data=summarize(folder)
        data['results']['guide/actions'][1]['total']=88
        with self.assertRaises(ValueError):validate(data)
    def test_falsified_material(self):
        d=self.sample()
        path=next((d/'writer').glob('*.md'))
        raw=path.read_text()
        for changed in ['X'+raw,raw+'X']:
            path.write_text(changed)
            with self.assertRaises(ValueError):summarize(d)
        path.write_text(raw)
        v=d/'writer/result.jsonl'
        v.write_text(v.read_text().splitlines()[0])
        with self.assertRaises(ValueError):summarize(d)
    def test_one(self):
        data=summarize(self.sample(versions=['11c7c19']))
        self.assertIn('初回評価',detail(data))
        self.assertNotIn('delta',data['results']['guide/actions'][0])
        render(self.d,{'ja':data},[])
        self.assertIn('比較元なし',(self.d/'index.html').read_text())
        with (self.d/'pages.csv').open(encoding='utf-8-sig') as f:
            self.assertEqual(next(csv.DictReader(f))['初版比'],'')
        row=next(iter(data['votes']['user'].values()))
        row['answers'][0][2]='not in the source'
        with self.assertRaises(ValueError):validate(data)
    def test_paired(self):
        for l in ('ja','en'):
            d=self.sample(l,['b439f66','11c7c19'],'guide/document-structure')
            data=summarize(d)
            (d/'scores.json').write_text(json.dumps(data))
        reports,gaps=collect(self.d)
        self.assertFalse(gaps)
        render(self.d,reports,gaps)
        self.assertTrue((self.d/'index.html').exists())
        data['criteria']['guide/document-structure'][0]='X'
        (d/'scores.json').write_text(json.dumps(data))
        with self.assertRaises(ValueError):collect(self.d)
if __name__=='__main__':
    unittest.main()
