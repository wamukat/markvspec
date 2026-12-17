"""Validate independent JSONL ratings, then produce a self-contained comparison."""
import json
import hashlib
from prepare import sources_at
import re
import sys
from pathlib import Path
from statistics import mean

ROLES = ['beginner', 'user', 'technical', 'writer']
AXES = '目的 読解 充足 具体性 視覚 検索性 文章 導線'.split()


def require(ok, message):
    if not ok:
        raise ValueError(message)


def metrics(source):
    fences = r'(?ms)^```[^\n]*\n.*?^```[ \t]*$'
    prose = re.sub(fences, '', source)
    def count(pattern):
        return len(re.findall(pattern, prose, re.M))
    return {
        '見出し': count(r'^#{1,6} |<h[1-6]\b'),
        '画像': count(r'!\[.*?\]\(|<img\b'),
        '構造図': count(r'class="document-structure-visual"'),
        '表': count(r'^\|\s*:?-{3,}|<table\b'),
        'コード枠': len(re.findall(fences, source)) + count(r'<pre\b'),
        '本文リンク': count(r'(?<!!)\[.*?\]\(|<a\s+href='),
    }


def check_row(row, src, label):
    scores = row['scores']
    require(len(scores)==7 and all(type(n) is int and 0<=n<=4 for n in scores), label+' scores')
    require(len(row['why'])==7 and all(isinstance(s,str) and s.strip() for s in row['why']), label+' reasons')
    require(isinstance(row['risk'],str) and len(row['answers'])==5, label+' fields')
    for i,(ok,answer,quote) in enumerate(row['answers'],1):
        require(type(ok) is int and ok in (0,1) and answer.strip(), f'{label} Q{i}')
        require(quote in src and (not ok or quote.strip()), f'{label} Q{i} quote {quote!r}')


def load_votes(folder, sources, headers):
    votes = {}
    for role in ROLES:
        rows = {}
        for line in (folder/role/'result.jsonl').read_text().splitlines():
            row = json.loads(line)
            key = str(row['id'])
            label = role+' '+key
            require(key in sources and key not in rows, label+' invalid ID')
            head,src = (folder/role/(key+'.md')).read_text().split('\n-----\n',1)
            require(head==headers[key], label+' different questions')
            require(src == sources[key], label+' inconsistent source')
            check_row(row, src, label)
            rows[key] = row
        require(set(rows)==set(sources), role+' missing IDs')
        votes[role] = rows
    return votes


def evaluate(rows, weights, source):
    require(len(weights)==8 and sum(weights)==100 and min(weights)>=0,'weights')
    axes = []
    for row in rows:
        a = [n*25 for n in row['scores']]
        a.insert(1,sum(ans[0] for ans in row['answers'])*20)
        axes.append(a)
    totals = [sum(v*w for v,w in zip(a,weights))/100 for a in axes]
    hits = [sum(ans[0] for ans in group) for group in zip(*(r['answers'] for r in rows))]
    flags = []
    if hits[0]<3:
        flags.append('必須問未達')
    if 2 in hits:
        flags.append('読解の票割れ')
    if max(totals)-min(totals)>=15:
        flags.append('評価者差')
    if any(r['risk'] for r in rows):
        flags.append('指摘あり')
    return dict(total=mean(totals), axes=list(map(mean,zip(*axes))), by_role=totals,
                hits=hits, passed=sum(h>=3 for h in hits), flags=flags, counts=metrics(source))


def recalculate(key, sources, votes):
    weights = key['weights']
    result = {}
    for page,ids in key['pages'].items():
        kind = key['tasks'][page]['type']
        records = []
        for k in ids:
            row = evaluate([votes[role][k] for role in ROLES],weights[kind],sources[k])
            if records:
                last = records[-1]
                for label,base in [('初版',records[0]),('前版',last)]:
                    if label=='前版' and last is records[0]:
                        continue
                    lost = [i for i,(a,b) in enumerate(zip(base['hits'],row['hits']),1) if a>=3>b]
                    if lost:
                        row['flags'].append(label+'から正答消失 '+', '.join('Q'+str(i) for i in lost))
                row['baseline_delta'] = row['total']-records[0]['total']
                if len(records)>1:
                    if row['baseline_delta'] < 0:
                        row['flags'].append('初版比総合低下')
                    for axis,now,prev in zip(AXES,row['axes'],records[0]['axes']):
                        if now-prev<=-20:
                            row['flags'].append('初版比'+axis+'低下')
                row['delta'] = row['total']-last['total']
                if row['delta'] < 0:
                    row['flags'].append('総合低下')
                for axis,now,prev in zip(AXES,row['axes'],last['axes']):
                    if now-prev<=-20:
                        row['flags'].append(axis+'低下')
            records.append(row)
        result[page] = records
    return result


def reading_report(folder):
    key = json.loads((folder/'key.json').read_text())
    require((folder/'rubric.md').read_text()==key['rubric'], 'rubric changed')
    blobs = sources_at(key['refs'],key['lang'],key['pages'])
    sources, headers = {}, {}
    for page, ids in key['pages'].items():
        spec = key['tasks'][page]
        require(len(ids)==len(key['refs']), page+' versions')
        for ref,k in zip(key['refs'],ids):
            path = f"docs/{key['lang']}/{page}.md"
            require(k not in sources or sources[k]==blobs[ref,path], 'reused ID')
            sources[k] = blobs[ref,path]
            headers[k] = '\n'.join([spec['type'],*spec['tasks']])
    votes = load_votes(folder,sources,headers)
    result = recalculate(key, sources, votes)
    return dict(**key,roles=ROLES,labels=AXES,votes=votes,results=result,
                sha256={k:hashlib.sha256(src.encode()).hexdigest() for k,src in sources.items()},
                orders={r:(folder/r/'order').read_text().splitlines() for r in ROLES})


def summarize(folder):
    import context
    data = reading_report(folder)
    path = folder/'context.json'
    if path.exists() or data['rubric'].startswith('# 比較評価 v3'):
        data['context'] = json.loads(path.read_text())
        context.apply(data,data['results'],folder)
    return data


if __name__=='__main__':
    from report import render
    report = summarize(Path(sys.argv[1]))
    out = Path(sys.argv[2])
    out.mkdir(parents=True,exist_ok=False)
    (out/'scores.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
    (out/'index.html').write_text(render(report))
    for page,records in report['results'].items():
        print(page,*(f"{r['total']:.1f} ({r['passed']}/5)" for r in records))
