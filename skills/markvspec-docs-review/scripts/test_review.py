"""Run from the repository root with the evaluation commits available."""
import csv
import context
import json
from pathlib import Path
import tempfile
import unittest
from prepare import prepare,git
from score import summarize,ROLES
from compare import validate,coverage,collect,render
from report import render as detail

config = Path('skills/markvspec-docs-review/references/full/tasks.json')
class Acceptance(unittest.TestCase):
    def setUp(self):
        t=tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.d=Path(t.name)
    def sample(self,lang='ja',versions=('9b1e963','b439f66','11c7c19'),p='guide/actions',stage=True):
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
        if stage:
            self.stage(d,p)
        return d

    def stage(self,d,p):
        context.freeze(d)
        plan=json.loads((d/'context.json').read_text())
        for role in ROLES:
            with (d/role/'context/result.jsonl').open('w') as f:
                for i,k in enumerate(plan['pages'][p]):
                    row=dict(id=k,scores=[3,3,3],why=['見出し','前後','経路'],
                             motivation=['pass','問い','根拠'])
                    if i==0 and role=='beginner':
                        row['scores'][1]=1
                        row['motivation'][0]='fail'
                    if i>0:
                        row['scores'][2]=2
                    print(json.dumps(row),file=f)

    def test_lookup(self):
        votes=[dict(scores=[3,3,3],why=['分類','項目群','目次'],
                    motivation=['na','いつ使うか','記法を引く辞書']) for _ in ROLES]
        for kind in ['index','reference']:
            for row in votes:
                context.check_vote(row,kind)
        first=dict(flags=[])
        context.aggregate(first,votes,[])
        self.assertFalse(first['flags'])
        for row in votes:
            row['motivation']=['pass','いつ使うか','導入を兼ねる']
        last=dict(flags=[])
        context.aggregate(last,votes,[first])
        self.assertIn('要確認 初版比動機適用変更',last['flags'])

    def test_mixed_to_exempt(self):
        votes=[dict(scores=[3,None,3],motivation=['na','問','辞書']) for _ in ROLES]
        votes[0]=dict(scores=[3,3,3],motivation=['pass','問','導入'])
        previous=[]
        for _ in range(2):
            mixed=dict(flags=[])
            context.aggregate(mixed,votes,previous)
            self.assertEqual(context.columns(mixed)[1],'適用割れ')
            self.assertFalse(any('適用変更' in f for f in mixed['flags']))
            previous.append(mixed)
        votes[0]=votes[1]
        latest=dict(flags=[])
        context.aggregate(latest,votes,previous)
        self.assertEqual(context.columns(latest)[1],'該当なし')
        for baseline in ('初版比','前版比'):
            for check in ('連続性','動機'):
                self.assertIn('要確認 '+baseline+check+'適用変更',latest['flags'])

    def test_split(self):
        for lang in ('ja','en'):
            d=self.sample(lang,['6c47b64','0c9c0a2'],'guide/document-structure')
            data=summarize(d)
            first,last=data['results']['guide/document-structure']
            self.assertEqual(first['passed'],5)
            self.assertEqual(first['structure'],[3,2.5,3])
            self.assertIn('要確認 連続性評価割れ',first['flags'])
            self.assertIn('要確認 動機未達',first['flags'])
            self.assertIn('要確認 初版比配置低下',last['flags'])
            self.assertIn('要確認 動機未達',detail(data))
            (d/'scores.json').write_text(json.dumps(data))
        reports,gaps=collect(self.d)
        self.assertIn('docs/en/guide/screen-data.md',gaps)
        render(self.d,reports,gaps)
        for filename in ('index.html','pages.csv'):
            self.assertIn('要確認 初版比配置低下',(self.d/filename).read_text())
        root=self.d
        self.d=root/'new'
        for lang in ('ja','en'):
            d=self.sample(lang,['0c9c0a2'],'guide/screen-data')
            new=summarize(d)
            self.assertNotIn('delta',new['results']['guide/screen-data'][0])
            (d/'scores.json').write_text(json.dumps(new))
        reports,left=collect(root,self.d)
        self.assertEqual(set(gaps)-set(left),{f'docs/{l}/guide/screen-data.md' for l in ('ja','en')})
        self.assertIn('docs/en/guide/index.md',left)
        render(root,reports,left)
        self.assertIn('別途評価した新設ページ',(root/'index.html').read_text())
        self.d=root/'existing'
        for lang in ('ja','en'):
            d=self.sample(lang,['0c9c0a2'],'guide/index')
            (d/'scores.json').write_text(json.dumps(summarize(d)))
        with self.assertRaisesRegex(ValueError,'existed'):collect(root,self.d)

    def test_same_body_new_sidebar(self):
        data=summarize(self.sample(versions=['6c47b64','0c9c0a2'],p='guide/actions'))
        a,b=data['results']['guide/actions']
        self.assertEqual(len(data['votes']['writer']),1)
        self.assertNotEqual(a['context_id'],b['context_id'])
        self.assertIn('要確認 初版比配置低下',b['flags'])
        validate(data)
        b['structure'][2]=4
        with self.assertRaises(ValueError):validate(data)

    def test_freeze(self):
        d=self.sample(versions=['6c47b64'],stage=False)
        with self.assertRaises(FileNotFoundError):summarize(d)
        self.stage(d,'guide/actions')
        path=d/'writer/result.jsonl'
        original=path.read_text()
        path.write_text(original.replace('[3, 3','[4, 3'))
        with self.assertRaises(ValueError):summarize(d)
        path.write_text(original)
        path=d/'writer/context/result.jsonl'
        row=json.loads(path.read_text())
        row['scores'][1]=None
        path.write_text(json.dumps(row))
        result=summarize(d)['results']['guide/actions'][0]
        self.assertIn('要確認 連続性適用割れ',result['flags'])
        for role in ROLES:
            (d/role/'context/result.jsonl').write_text(json.dumps(row))
        result=summarize(d)['results']['guide/actions'][0]
        self.assertEqual(context.columns(result)[1],'該当なし')
        row['motivation'][0]='na'
        path.write_text(json.dumps(row))
        with self.assertRaises(ValueError):summarize(d)
        path.write_text('')
        with self.assertRaises(ValueError):summarize(d)

    def test_legacy(self):
        for lang in ('ja','en'):
            d=self.sample(lang,['6c47b64'],stage=False)
            key=json.loads((d/'key.json').read_text())
            key['rubric']=git('show','6c47b64:skills/markvspec-docs-review/references/rubric.md')
            (d/'rubric.md').write_text(key['rubric'])
            (d/'key.json').write_text(json.dumps(key))
            if lang=='en':
                self.stage(d,'guide/actions')
            data=summarize(d)
            validate(data)
            (d/'scores.json').write_text(json.dumps(data))
        with self.assertRaises(ValueError):collect(self.d)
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
