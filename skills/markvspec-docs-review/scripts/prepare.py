"""Create anonymized, independently shuffled reading sets from Git blobs."""
import json, random, subprocess, sys
from pathlib import Path

def git(*args):
    return subprocess.check_output(['git', *args]).decode()

def prepare(config, lang, dest, revisions):
    refs_dir = Path(__file__).resolve().parents[1]/'references'
    tasks = json.loads(Path(config).read_text())
    criteria = json.loads(Path(config).with_name('key.json').read_text())
    rubric = (refs_dir/'rubric.md').read_text()
    weights = json.loads((refs_dir/'weights.json').read_text())
    for name, spec in tasks.items():
        if len(spec['tasks']) != 5 or len(criteria[name]) != 5 or spec['type'] not in weights:
            raise ValueError(name)
    if len(revisions) < 2:
        raise ValueError('supply at least two revisions in chronological order')
    refs = [git('rev-parse','--verify',r+'^{commit}').strip() for r in revisions]
    dest.mkdir(parents=True, exist_ok=False)
    rng = random.SystemRandom()
    ids = iter(rng.sample(range(10000,100000), len(tasks)*len(refs)))
    mapping = {}
    for name, spec in tasks.items():
        path = f'docs/{lang}/{name}.md'
        seen = {}
        mapping[name] = []
        for ref in refs:
            source = git('show',ref+':'+path)
            if source not in seen:
                seen[source] = str(next(ids))
            mapping[name].append(seen[source])
        for source, key in seen.items():
            for role in ['beginner','user','technical','writer']:
                folder = dest/role
                folder.mkdir(exist_ok=True)
                header = spec['type']+'\n'+'\n'.join(spec['tasks'])+'\n-----\n'
                (folder/(key+'.md')).write_text(header+source)
    for role in ['beginner','user','technical','writer']:
        folder = dest/role
        order = sorted(p.name for p in folder.glob('*.md'))
        rng.shuffle(order)
        (folder/'order').write_text('\n'.join(order)+'\n')
    (dest/'rubric.md').write_text(rubric)
    record = dict(refs=refs,lang=lang,pages=mapping,tasks=tasks,criteria=criteria,
                  rubric=rubric,weights=weights)
    (dest/'key.json').write_text(json.dumps(record,ensure_ascii=False,indent=2))

if __name__=='__main__':
    prepare(sys.argv[1],sys.argv[2],Path(sys.argv[3]),sys.argv[4:])
