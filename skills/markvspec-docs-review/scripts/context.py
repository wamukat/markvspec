"""Freeze the four reading ballots before releasing anonymous navigation maps."""
from functools import lru_cache
import hashlib
import json
import random
import re
import sys
from pathlib import Path
from statistics import mean
from prepare import git, sources_at

LABELS = ['主題', '連続性', '配置']
RUBRIC = Path(__file__).resolve().parents[1]/'references/rubric.md'


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


@lru_cache(maxsize=16)
def navigation(ref, lang):
    root = f'docs/{lang}/'
    paths = git('ls-tree','-r','--name-only',ref,'--',root).splitlines()
    names = [p[len(root):-3] for p in paths if p.endswith('.md') and not p.startswith(root+'maintainers/')]
    blobs = sources_at([ref],lang,names)
    sidebar = git('show',ref+':docs-site/astro.config.mjs').split('sidebar:',1)[1]
    sections = ['# サイト目次', sidebar]
    for (_, path), body in blobs.items():
        sections.append('## '+path)
        if path.endswith(('/README.md','/index.md')):
            sections.append(body)
        else:
            prose = re.sub(r'(?ms)^```[^\n]*\n.*?^```[ \t]*$', '', body)
            sections.extend(re.findall(r'^#{1,6} .*',prose,re.M))
    return '\n'.join(sections)


def materials(data, plan):
    """Build from Git for both distribution and independent verification."""
    maps = plan['maps']
    if (len(maps)!=len(data['refs']) or len(set(maps))!=len(maps)
            or set(plan['pages'])!=set(data['pages'])):
        raise ValueError('navigation mapping')
    files = {}
    for name, ref in zip(maps,data['refs']):
        if not re.fullmatch(r'map-\d{5}\.md',name):
            raise ValueError('map ID')
        files[name] = navigation(ref,data['lang'])
    kinds = {}
    for page, ids in data['pages'].items():
        if len(plan['pages'][page])!=len(maps):
            raise ValueError('context revisions')
        for key, reading, name in zip(plan['pages'][page],ids,maps):
            if not re.fullmatch(r'\d{5}',key) or key in kinds:
                raise ValueError('context ID')
            kinds[key] = data['tasks'][page]['type']
            files[key+'.md'] = f"{reading}\ndocs/{data['lang']}/{page}.md\n{name}\n"
    return files, kinds


def lock(data):
    return digest({k:data[k] for k in ('refs','lang','pages','tasks','criteria','rubric','weights','votes','sha256')})


# Only accept the exact published rubrics for archived ballots.
LEGACY_V2 = 'f54675c10080b4c0439de174e7138ae3bebe2c6f2322ce9f68599dd247f85d9c'
LEGACY_V3 = '108ff87ae6be49ab7216572c8447c79a83e94395eed9556bc0eadc756fece53b'


def known_rubric(text, legacy):
    return text == RUBRIC.read_text() or hashlib.sha256(text.encode()).hexdigest() in legacy


def freeze(folder):
    from score import reading_report
    data = reading_report(folder)
    rubric = RUBRIC.read_text()
    if not known_rubric(data['rubric'], (LEGACY_V2, LEGACY_V3)):
        raise ValueError('different reading rubric')
    rng = random.SystemRandom()
    refs = data['refs']
    ids = iter(rng.sample(range(10000,100000),len(refs)*(len(data['pages'])+1)))
    plan = dict(maps=[f'map-{next(ids)}.md' for _ in refs],
                pages={p:[str(next(ids)) for _ in refs] for p in data['pages']},
                rubric=rubric, reading=lock(data))
    files, kinds = materials(data,plan)
    plan['digest'] = digest(files)
    with (folder/'context.json').open('x') as stream:
        json.dump(plan,stream,ensure_ascii=False,indent=2)
    for role in data['roles']:
        target = folder/role/'context'
        target.mkdir()
        order = [k+'.md' for k in kinds]
        rng.shuffle(order)
        (target/'order').write_text('\n'.join(order)+'\n')
        (target/'rubric.md').write_text(rubric)
        for name, text in files.items():
            (target/name).write_text(text)


def check_vote(row, kind):
    def strings(items):
        return isinstance(items,list) and len(items)==3 and all(isinstance(s,str) and s.strip() for s in items)
    scores = row['scores']
    if not isinstance(scores,list) or len(scores)!=3 or not strings(row['why']):
        raise ValueError('missing structural evidence')
    for i,n in enumerate(scores):
        if not (i==1 and n is None) and not (type(n) is int and 0<=n<=4):
            raise ValueError('invalid structural score')
    motive = row['motivation']
    if not strings(motive) or motive[0] not in ('pass','fail','na') or (kind=='guide' and motive[0]=='na'):
        raise ValueError('invalid motivation evidence')


def applicability(score, axis, flags):
    if score is not None:
        return '適用'
    return '適用割れ' if any(f.endswith(axis+'適用割れ') for f in flags) else '該当なし'


def motivation_scope(statuses):
    # A pass and a failure are both applicable. Only na is exempt.
    return {status!='na' for status in statuses}


def aggregate(record, rows, previous):
    scores = []
    alerts = []
    comparisons = [('初版比', previous[0])] if previous else []
    if len(previous)>1:
        comparisons.append(('前版比', previous[-1]))
    for i,axis in enumerate(LABELS):
        values = [r['scores'][i] for r in rows]
        if None in values:
            if any(v is not None for v in values):
                alerts.append(axis+'適用割れ')
            scores.append(None)
        else:
            scores.append(mean(values))
            if scores[-1]<3:
                alerts.append(axis+'低点')
            if max(values)-min(values)>=2:
                alerts.append(axis+'評価割れ')
        for label, prior in comparisons:
            old = prior['structure'][i]
            prefix = label+axis
            current = applicability(scores[-1],axis,alerts)
            if applicability(old,axis,prior['flags'])!=current:
                alerts.append(prefix+'適用変更')
            elif old is not None and scores[-1]<old:
                alerts.append(prefix+'低下')
    statuses = {r['motivation'][0] for r in rows}
    if 'fail' in statuses:
        alerts.append('動機未達')
    if 'na' in statuses and len(statuses)>1:
        alerts.append('動機適用割れ')
    for label, prior in comparisons:
        if motivation_scope(statuses)!=motivation_scope(prior['motivation'].split('/')):
            alerts.append(label+'動機適用変更')
    record['structure'] = scores
    record['motivation'] = '/'.join(sorted(statuses))
    record['flags'].extend('要確認 '+a for a in alerts)


def apply(data, results, folder=None):
    plan = data['context']
    if plan['reading']!=lock(data) or not known_rubric(plan['rubric'], (LEGACY_V3,)):
        raise ValueError('different frozen reading or context rubric')
    files,kinds = materials(data,plan)
    if plan['digest']!=digest(files):
        raise ValueError('different context materials')
    if folder:
        plan['votes'] = {}
        plan['orders'] = {}
        for role in data['roles']:
            target = folder/role/'context'
            for name,text in files.items():
                if (target/name).read_text()!=text:
                    raise ValueError(role+' context changed')
            if (target/'rubric.md').read_text()!=plan['rubric']:
                raise ValueError(role+' changed rubric')
            plan['orders'][role] = (target/'order').read_text().splitlines()
            votes = plan['votes'][role] = {}
            for line in (target/'result.jsonl').read_text().splitlines():
                row = json.loads(line)
                k = str(row['id'])
                if k in votes:
                    raise ValueError(role+' duplicate context ID')
                votes[k] = row
    if set(plan['votes'])!=set(data['roles']):
        raise ValueError('missing context roles')
    for role,votes in plan['votes'].items():
        if set(votes)!=set(kinds) or sorted(plan['orders'][role])!=sorted(k+'.md' for k in kinds):
            raise ValueError(role+' context IDs differ')
        for k,row in votes.items():
            if str(row['id'])!=k:
                raise ValueError(role+' wrong context ID')
            check_vote(row,kinds[k])
    for page, records in results.items():
        for i,(k,record) in enumerate(zip(plan['pages'][page],records)):
            record['context_id'] = k
            aggregate(record,[plan['votes'][r][k] for r in data['roles']],records[:i])


def columns(record):
    if 'structure' not in record:
        return []
    values = [str(v) if v is not None else applicability(v,axis,record['flags'])
              for axis,v in zip(LABELS,record['structure'])]
    return values+[record['motivation']]


if __name__=='__main__':
    freeze(Path(sys.argv[1]))
