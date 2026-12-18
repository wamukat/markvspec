"""Independent user checks, kept separate from the four reading assessments."""
import argparse
import csv
from html import escape
import json
from editions import check_public, japanese
from pathlib import Path
import random

from prepare import git

ROOT = Path(__file__).resolve().parents[1] / 'references'
ROLES = ('reader', 'editor')
PROFILES = {
    'A': '導入検討。ブラウザのみ。製品知識なし。',
    'B': '初回作成。VS Code と拡張のみ。Node.js・Git・既存ファイルなし。',
    'C': '既存仕様を拡張で編集。プレビュー経験あり。CLI は前提外。',
    'D': '自分の案件で検証・配布。Node.js・npm・CLI・拡張あり。本体の開発環境なし。',
    'E': '受領したHTML・PDFのレビュー。作成環境なし。'
}


def read(path):
    return json.loads(path.read_text())


def save(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2))


def catalog():
    users = read(ROOT/'full/users.json')
    if set(users) != set(read(ROOT/'full/tasks.json')) | {'extension'}:
        raise ValueError('User coverage mismatch')
    for profile, goal in users.values():
        if profile not in PROFILES or not goal.strip():
            raise ValueError('Missing user or goal')
    return users


def prepare(folder, versions, pages, current_ja=False):
    users = japanese()[0] if current_ja else catalog()
    refs = [git('rev-parse', '--verify', r+'^{commit}').strip() for r in versions]
    pages = pages or list(users)
    check_public(git, refs, "ja", set(pages) - {"extension"})
    if len(set(pages)) != len(pages) or len(set(refs)) != len(refs):
        raise ValueError('Duplicate page or revision')
    rng = random.SystemRandom()
    docs, rows = {}, []
    for page in pages:
        profile, goal = users[page]
        for lang in (['ja'] if current_ja else ['en'] if page == 'extension' else ['ja', 'en']):
            path = ('packages/vscode-extension/README.md' if page == 'extension'
                    else f'docs/{lang}/{page}.md')
            seen, ids = {}, []
            for ref in refs:
                source = git('show', ref+':'+path)
                if source not in seen:
                    uid = str(rng.randrange(10**12, 10**13))
                    while uid in docs:
                        uid = str(rng.randrange(10**12, 10**13))
                    seen[source] = uid
                    docs[uid] = f'{profile} {PROFILES[profile]}\n目的・成功条件　{goal}\n-----\n{source}'
                ids.append(seen[source])
            rows.append(dict(page=page, lang=lang, profile=profile, goal=goal, ids=ids))
    folder.mkdir(parents=True)
    save(folder/'key.json', dict(refs=refs, rows=rows, profiles=PROFILES))
    for role in ROLES:
        dest = folder/role
        dest.mkdir()
        (dest/'rubric.md').write_bytes((ROOT/'users.md').read_bytes())
        order = list(docs)
        rng.shuffle(order)
        (dest/'order').write_text('\n'.join(order)+'\n')
        for uid in order:
            (dest/(uid+'.md')).write_text(docs[uid])


def verdict(current, previous, decision):
    if any(a is None for a in current):
        return '保留'
    if 0 in current or any(old is not None and score < old
                           for pair in previous for old, score in zip(pair, current)):
        return '修正'
    if any(None in pair for pair in previous):
        return '保留'
    if 1 in current:
        return '確認済' if decision.strip() else '要確認'
    return '通過'


def load_votes(folder, key):
    expected = {uid for row in key['rows'] for uid in row['ids']}
    votes = {}
    for role in ROLES:
        dest = folder/role
        path = dest/'result.jsonl'
        votes[role] = {}
        for line in (path.read_text().splitlines() if path.exists() else []):
            vote = json.loads(line)
            uid = vote['id']
            if uid not in expected or uid in votes[role]:
                raise ValueError('Invalid or duplicate id '+uid)
            source = (dest/(uid+'.md')).read_text().split('\n-----\n', 1)[1]
            if (any(type(vote[a]) is not int or not 0 <= vote[a] <= 2 for a in ('need', 'focus'))
                    or not vote['why'].strip() or not vote['quote'].strip() or vote['quote'] not in source):
                raise ValueError('Invalid score or evidence '+uid)
            votes[role][uid] = vote
    return votes


def summarize(folder):
    key = read(folder/'key.json')
    votes = load_votes(folder, key)
    decisions = read(folder/'decisions.json') if (folder/'decisions.json').exists() else {}
    result = []
    for item in key['rows']:
        for axis in ('need', 'focus'):
            history = []
            for i, uid in enumerate(item['ids']):
                pair = [votes[role].get(uid, {}) for role in ROLES]
                scores = [v.get(axis) for v in pair]
                mean = sum(scores)/2 if None not in scores else None
                previous = [history[0], history[-1]] if history else []
                name = uid+'-'+axis
                decision = decisions.get(name, '')
                state = verdict(scores, previous, decision)
                row = dict(page=item['page'], lang=item['lang'], user=item['profile'],
                           goal=item['goal'], axis=axis, revision=key['refs'][i], id=uid,
                           reader=scores[0], editor=scores[1], mean=mean)
                for label, old in zip(('first', 'previous'), previous or [None, None]):
                    row[label+'_delta'] = (mean-sum(old)/2 if old and None not in old
                                           and mean is not None else None)
                row.update(status=state, decision=decision)
                for role, vote in zip(ROLES, pair):
                    row[role+'_quote'] = vote.get('quote', '')
                    row[role+'_why'] = vote.get('why', '')
                result.append(row)
                history.append(scores)
    return result


def report(folder):
    rows = summarize(folder)
    final = read(folder/'key.json')['refs'][-1]
    blocked = any(r['status'] == '保留' or (r['revision'] == final and
                  r['status'] not in ('通過', '確認済')) for r in rows)
    save(folder/'users.json', rows)
    with (folder/'users.csv').open('w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=rows[0])
        writer.writeheader()
        writer.writerows(rows)
    html = ['<!doctype html><html lang="ja"><meta charset="utf-8">',
            '<meta name="viewport" content="width=device-width,initial-scale=1">',
            '<title>利用者別の過不足</title><style>body{font:16px/1.6 system-ui;margin:auto;'
            'max-width:64em;padding:1em;color:#183553;overflow-wrap:anywhere}'
            'section{border-top:1px solid #abc}summary{cursor:pointer}b{color:#08685e}</style>',
            '<h1>利用者別の過不足</h1>', '要対応' if blocked else '独立受入レビューへ',
            ' · <a href="users.csv">CSV</a> · <a href="users.json">JSON</a>']
    for r in rows:
        if r['axis'] == 'need' and r['first_delta'] is None and r['revision']==rows[0]['revision']:
            html.append('<section><h2>'+escape(r['lang']+' / '+r['page']+' · '+r['user'])+
                        '</h2>'+escape(r['goal'])+'</section>')
        axis = '必要な情報' if r['axis']=='need' else '余分な情報の少なさ'
        delta = ' / '.join('—' if v is None else f'{v:+.2f}'
                           for v in (r['first_delta'], r['previous_delta']))
        html.append(f"<details><summary>{r['revision'][:8]}　{axis} "
                    f"<b>{r['mean'] if r['mean'] is not None else '欠測'}</b> / 2　"
                    f"初版比・直前比 {delta}　{r['status']}</summary>")
        for role in ROLES:
            html.append(f"<p>{role} {r[role]}　"+escape(r[role+'_quote']+'　'+r[role+'_why'])+'</p>')
        html.append(escape(r['decision'])+'</details>')
    (folder/'users.html').write_text('\n'.join(html)+'</html>')
    return blocked


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    commands = cli.add_subparsers(dest='command', required=True)
    setup = commands.add_parser('prepare')
    setup.add_argument('folder', type=Path)
    setup.add_argument('versions', nargs='+')
    setup.add_argument('--current-ja', action='store_true')
    setup.add_argument('--page', action='append')
    commands.add_parser('report').add_argument('folder', type=Path)
    args = cli.parse_args()
    if args.command == 'prepare':
        prepare(args.folder, args.versions, args.page, args.current_ja)
    else:
        raise SystemExit(int(report(args.folder)))
