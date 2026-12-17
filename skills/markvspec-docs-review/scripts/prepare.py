"""Create anonymized, independently shuffled reading sets from Git blobs."""
import argparse
import json
import random
import subprocess
from pathlib import Path

def git(*args):
    return subprocess.check_output(['git', *args]).decode()

def sources_at(refs, lang, names):
    # One Git invocation also keeps large bilingual comparisons inexpensive.
    specs = [f'{ref}:docs/{lang}/{name}.md' for name in names for ref in refs]
    lines = ('\n'.join(specs)+'\n').encode()
    data = subprocess.check_output(['git', 'cat-file', '--batch'], input=lines)
    start = 0
    result = {}
    for spec in specs:
        end = data.index(b'\n',start)
        fields = data[start:end].split()
        if len(fields)!=3 or fields[1]!=b'blob':
            raise ValueError(f'{spec} is absent. Check the mapping for new, moved or deleted pages.')
        start = end + 1
        end = start + int(fields[2])
        ref, path = spec.split(':',1)
        result[ref,path] = data[start:end].decode()
        start = end + 1
    return result


def prepare(config, lang, dest, revisions, pages=None):
    refs_dir = Path(__file__).resolve().parents[1]/'references'
    tasks = json.loads(Path(config).read_text())
    criteria = json.loads(Path(config).with_name('key.json').read_text())
    rubric = (refs_dir/'rubric.md').read_text()
    weights = json.loads((refs_dir/'weights.json').read_text())
    if pages:
        tasks = {name: tasks[name] for name in pages}
        criteria = {name: criteria[name] for name in pages}
    if not tasks or not revisions:
        raise ValueError('No pages or revisions')
    for name, spec in tasks.items():
        if (len(spec['tasks']) != 5 or len(criteria[name]) != 5 or spec['type'] not in weights
                or any(not q.strip() or '\n' in q for q in (*spec['tasks'],*criteria[name]))):
            raise ValueError(name)
    refs = [git('rev-parse','--verify',r+'^{commit}').strip() for r in revisions]
    sources = sources_at(refs, lang, tasks)
    dest.mkdir(parents=True, exist_ok=False)
    rng = random.SystemRandom()
    ids = iter(rng.sample(range(10000,100000), len(tasks)*len(refs)))
    mapping = {}
    for name, spec in tasks.items():
        path = f'docs/{lang}/{name}.md'
        seen = {}
        mapping[name] = []
        for ref in refs:
            source = sources[ref,path]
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
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('config')
    cli.add_argument('lang', choices=['ja','en'])
    cli.add_argument('dest', type=Path)
    cli.add_argument('revisions', nargs='+')
    cli.add_argument('--page', action='append', help='Path relative to language root, without .md')
    args = cli.parse_args()
    prepare(args.config, args.lang, args.dest, args.revisions, args.page)
