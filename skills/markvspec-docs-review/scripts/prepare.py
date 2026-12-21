"""Create anonymized, independently shuffled reading sets from Git blobs."""
import argparse
import json
from editions import CURRENT, check_public, japanese, menu_pages, source_menu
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


def navigation_sources(ref, lang):
    root = f'docs/{lang}/'
    menu = source_menu(git, ref, lang)
    if menu is not None:
        names = menu_pages(menu)
        blobs = sources_at([ref], lang, names)
        # Give readers the displayed titles, not just implementation slugs.
        lines = []
        for label, group in menu.items():
            lines.append('# ' + label)
            for slug in group:
                name = slug if '/' in slug else 'manual/' + slug
                title = blobs[ref, root + name + '.md'].splitlines()[0].removeprefix('# ')
                lines.append('- ' + name + ' ' + title)
        return '\n'.join(lines), blobs
    paths = git('ls-tree', '-r', '--name-only', ref, '--', root).splitlines()
    names = [p[len(root):-3] for p in paths if p.endswith('.md') and not p.startswith(root+'maintainers/')]
    sidebar = git('show', ref+':docs-site/astro.config.mjs').split('sidebar:', 1)[1]
    return sidebar, sources_at([ref], lang, names)


def prepare(config, lang, dest, revisions, pages=None):
    refs_dir = Path(__file__).resolve().parents[1]/'references'
    current_ja = Path(config).resolve() == CURRENT
    if current_ja:
        if lang != 'ja':
            raise ValueError('current-ja.tsv covers Japanese only')
        _, tasks, criteria = japanese()
    else:
        tasks = json.loads(Path(config).read_text())
        criteria = json.loads(Path(config).with_name('key.json').read_text())
    rubric = (refs_dir/'rubric.md').read_text()
    weights = json.loads((refs_dir/'weights.json').read_text())
    if pages:
        if len(pages) != len(set(pages)):
            raise ValueError('Duplicate page')
        tasks = {name: tasks[name] for name in pages}
        criteria = {name: criteria[name] for name in pages}
    if not tasks or not revisions:
        raise ValueError('No pages or revisions')
    for name, spec in tasks.items():
        if (len(spec['tasks']) != 5 or len(criteria[name]) != 5 or spec['type'] not in weights
                or any(not q.strip() or '\n' in q for q in (*spec['tasks'],*criteria[name]))):
            raise ValueError(name)
    refs = [git('rev-parse','--verify',r+'^{commit}').strip() for r in revisions]
    check_public(git, refs, lang, tasks, complete=current_ja and not pages)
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
