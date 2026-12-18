"""Independent order ballots accompanying the four context assessments."""
import argparse
import csv
import hashlib
from html import escape
import json
from pathlib import Path
import random
import re

from prepare import git, sources_at
from score import ROLES
from users import catalog, read, save, ROOT, PROFILES

QUESTIONS = {
    'index': 'どの入口を選べばよいか',
    'guide': '何を判断するために、どの例を使うか',
    'recipe': '何ができ、何を先に用意するか',
    'reference': '何を定義し、どの項目を引くか',
}
SPECIAL = {
    'guide/index': '目的の章か実習か、どちらへ進むか',
    'guide/migration': '更新前に何を保存し、どの版から進むか',
    'reference/limitations': 'どの症状から確認先を選ぶか',
    'reference/layout': '何をどこに配置できるか',
    'concepts/index': 'どんな課題を解決するか',
    'extension': '初回と既存ファイルのどちらから始めるか',
}
ROUTES = {
    'site': '導入判断と最初の画面の作成にそれぞれ直接進めるか',
    'guide': '静的な画面を組み立てた後で状態やデータに進めるか',
    'reference': '配置と要素をすぐ引け、詳細な文法にも進めるか',
}


def route_sources(ref, lang):
    root = f'docs/{lang}/'
    config = git('show', ref+':docs-site/astro.config.mjs').split('sidebar:', 1)[1]
    pages = git('ls-tree', '-r', '--name-only', ref, '--', root).splitlines()
    files = [path[len(root):-3] for path in pages if path.endswith('.md') and not path.startswith(root+'maintainers/')]
    blobs = sources_at([ref], lang, files)
    result = {'site': config}
    for path in pages:
        if not path.endswith('.md') or path.startswith(root+'maintainers/'):
            continue
        body = blobs[ref, path]
        slug = path[len(root):]
        group = slug.split('/')[0] if '/' in slug else 'site'
        if slug == 'README.md' or slug.endswith('/index.md'):
            result[group] = result.get(group, '')+'\n'+body
        links = re.findall(r'^(?:prev|next|sidebar):.*$', body, re.M)
        if links:
            result[group] = result.get(group, '')+'\n'+slug+'\n'+'\n'.join(links)
    return result


def prepare(dest, versions, pages):
    tasks = read(ROOT/'full/tasks.json')
    users = catalog()
    refs = [git('rev-parse', '--verify', v+'^{commit}').strip() for v in versions]
    pages = pages or list(users)
    if len(set(refs)) != len(refs) or len(set(pages)) != len(pages):
        raise ValueError('Duplicate page or revision')
    rng = random.SystemRandom()
    docs, groups = {}, []

    def add(lang, name, axes, goal, sources):
        ids = []
        for source in sources:
            uid = str(rng.getrandbits(80))
            docs[uid] = goal+'\n'+','.join(axes)+'\n-----\n'+source
            ids.append(uid)
        groups.append(dict(lang=lang, name=name, axes=axes, goal=goal, ids=ids))

    for lang in ['ja', 'en']:
        for page in pages:
            profile, goal = users[page]
            if page == 'extension':
                if lang == 'ja':
                    continue
                path, kind = 'packages/vscode-extension/README.md', 'recipe'
            else:
                path, kind = f'docs/{lang}/{page}.md', tasks[page]['type']
            question = SPECIAL.get(page, QUESTIONS[kind])
            add(lang, page, ['opening', 'body'],
                f'{kind} {profile} {PROFILES[profile]} {goal}。{question}',
                [git('show', ref+':'+path) for ref in refs])
        maps = [route_sources(ref, lang) for ref in refs]
        for group in sorted(set().union(*maps)):
            parts = [m.get(group, '') for m in maps]
            if group != 'site' and len(set(parts)) == 1 and not any(
                    p.startswith(group+'/') for p in pages) and len(set(m['site'] for m in maps)) == 1:
                continue
            sources = [m['site'] if group == 'site' else m['site']+'\n'+part
                       for m, part in zip(maps, parts)]
            add(lang, '@'+group, ['menu'], group+' '+ROUTES.get(group, QUESTIONS['index']), sources)
    dest.mkdir(parents=True)
    rubric = (ROOT/'order.md').read_text()
    save(dest/'key.json', dict(refs=refs, groups=groups, rubric=rubric,
                              hashes={k: hashlib.sha256(v.encode()).hexdigest() for k,v in docs.items()}))
    for role in ROLES:
        folder = dest/role
        folder.mkdir()
        order = list(docs)
        rng.shuffle(order)
        (folder/'order').write_text('\n'.join(order))
        (folder/'rubric.md').write_text(rubric)
        for uid in order:
            (folder/(uid+'.md')).write_text(docs[uid])

def flags(scores, prior):
    if None in scores and any(isinstance(n, int) for n in scores):
        return ['適用割れ']
    active = [n for n in scores if n is not None]
    issues = []
    if active and min(active) < 3:
        issues.append('低点')
    if active and max(active)-min(active) >= 2:
        issues.append('評価差')
    for old in prior:
        for a, b in zip(old, scores):
            if (a is None) != (b is None):
                issues.append('適用変更')
            elif a is not None and b < a:
                issues.append('低下')
    return sorted(set(issues))


def collect(folder):
    key = read(folder/'key.json')
    decisions = read(folder/'decisions.json') if (folder/'decisions.json').exists() else {}
    expected = {uid for item in key['groups'] for uid in item['ids']}
    votes = {}
    for role in ROLES:
        dest = folder/role
        order = (dest/'order').read_text().splitlines()
        if sorted(order) != sorted(expected) or (dest/'rubric.md').read_text() != key['rubric']:
            raise ValueError('Changed order materials')
        for uid in order:
            if hashlib.sha256((dest/(uid+'.md')).read_bytes()).hexdigest() != key['hashes'][uid]:
                raise ValueError(role+' changed document '+uid)
        votes[role] = {}
        path = dest/'result.jsonl'
        for line in (path.read_text().splitlines() if path.exists() else []):
            row = json.loads(line)
            uid = row['id']
            if uid not in expected or uid in votes[role]:
                raise ValueError(role+' duplicate or unknown id '+uid)
            votes[role][uid] = row
    result = []
    for item in key['groups']:
        for axis in item['axes']:
            history = []
            for i, uid in enumerate(item['ids']):
                evidence = []
                for role in ROLES:
                    entry = votes[role].get(uid, {}).get(axis)
                    if entry is None:
                        evidence.append(('欠測', '', ''))
                        continue
                    score, quote, reason = entry
                    doc = (folder/role/(uid+'.md')).read_text()
                    if ((score is not None and (type(score) is not int or not 0 <= score <= 4))
                            or not quote.strip() or quote not in doc.split('\n-----\n', 1)[1]
                            or not reason.strip()):
                        raise ValueError(role+' '+uid+' invalid '+axis)
                    evidence.append(entry)
                scores = [x[0] for x in evidence]
                missing = '欠測' in scores
                prior = [history[0], history[-1]] if history else []
                alerts = ['欠測'] if missing or any('欠測' in a for a in prior) else flags(scores, prior)
                decision = decisions.get(uid+'-'+axis, '').strip()
                state = ('保留' if '欠測' in alerts else '通過' if not alerts else
                         '確認済' if decision else '要確認')
                for j, (score, quote, reason) in enumerate(evidence):
                    row = dict(lang=item['lang'], page=item['name'], goal=item['goal'], axis=axis,
                               revision=key['refs'][i], id=uid, role=ROLES[j], score=score)
                    for name, old in zip(['first', 'previous'], prior or [None, None]):
                        row[name+'_delta'] = (score-old[j] if old and type(score) is int
                                              and type(old[j]) is int else None)
                    row.update(quote=quote, reason=reason, alerts='・'.join(alerts),
                               status=state, decision=decision)
                    result.append(row)
                history.append(scores)
    return result


def report(folder):
    rows = collect(folder)
    save(folder/'order.json', rows)
    with (folder/'order.csv').open('w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=rows[0])
        writer.writeheader()
        writer.writerows(rows)
    html = ['<!doctype html><html lang="ja"><meta charset="utf-8">',
            '<meta name="viewport" content="width=device-width,initial-scale=1">',
            '<title>説明順</title><style>body{font:16px/1.6 system-ui;max-width:60em;margin:auto;'
            'overflow-wrap:anywhere;padding:1em}details{padding:6px;border-bottom:1px solid #ddd}'
            'summary{cursor:pointer}</style><h1>説明順</h1>',
            '<a href="order.csv">CSV</a> · <a href="order.json">JSON</a>',
            '<p>冒頭 opening、本文 body、経路 menu。点数の後は初版比と直前比。— は対象外または初回。</p>']
    for r in rows:
        summary = '　'.join(str(r[k]) if r[k] is not None else '—' for k in
                           ('lang','page','axis','role','score','first_delta','previous_delta','status'))
        html.append('<details><summary>'+escape(summary)+'</summary>'+
                    '<br>'.join(escape(r[k]) for k in ('revision','goal','quote','reason','alerts','decision'))+
                    '</details>')
    (folder/'order.html').write_text('\n'.join(html)+'</html>')
    last = read(folder/'key.json')['refs'][-1]
    return any(r['status']=='保留' or (r['revision']==last and r['status']=='要確認') for r in rows)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    commands = cli.add_subparsers(dest='command', required=True)
    setup = commands.add_parser('prepare')
    setup.add_argument('folder', type=Path)
    setup.add_argument('versions', nargs='+')
    setup.add_argument('--page', action='append')
    commands.add_parser('report').add_argument('folder', type=Path)
    args = cli.parse_args()
    if args.command == 'prepare':
        prepare(args.folder, args.versions, args.page)
    else:
        raise SystemExit(int(report(args.folder)))
