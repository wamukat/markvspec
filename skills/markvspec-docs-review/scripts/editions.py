"""Bind each evaluation to the actual published Japanese menu of its revision."""
from pathlib import Path
import csv
import json

MENU = 'docs-site/src/manual.json'
CURRENT = Path(__file__).resolve().parents[1]/'references/current-ja.tsv'


def menu_pages(menu):
    names = [slug if '/' in slug else 'manual/' + slug
             for group in menu.values() for slug in group]
    if len(names) != len(set(names)) or 'manual/index' not in names:
        raise ValueError('Duplicate page or missing Japanese entry point')
    return names


def source_menu(git, ref, lang):
    if lang == 'ja' and git('ls-tree', '--name-only', ref, '--', MENU).strip():
        return json.loads(git('show', ref+':'+MENU))
    return None


def japanese():
    users, tasks, criteria = {}, {}, {}
    with CURRENT.open(encoding='utf-8') as stream:
        for row in csv.DictReader(stream, delimiter='\t'):
            page, goal = row['page'], row['goal']
            if (page in users or None in row or not all(x and x.strip() for x in row.values())
                    or row['reader'] not in list('ABCDE')
                    or row['type'] not in {'guide', 'index', 'recipe', 'reference', 'tutorial'}):
                raise ValueError(f'Invalid Japanese review: {row}')
            users[page] = [row['reader'], goal]
            tasks[page] = dict(type=row['type'], tasks=[
                f'「{goal}」には何を指定するか、またはどこに進むか？',
                'その作業を始める前に、何を用意または特定するか？',
                '期待した結果はどこで何と照合するか？',
                'どのような取り違えや確認の限界に注意するか？',
                'この確認を終えた後の次の操作・判断は？'])
            criteria[page] = [row[k] for k in ('action', 'start', 'check', 'trap', 'next')]
    return users, tasks, criteria


def check_public(git, refs, lang, pages, *, complete=False):
    for ref in refs:
        menu = source_menu(git, ref, lang)
        if menu is not None:
            published = set(menu_pages(menu))
            if complete and published - set(pages):
                raise ValueError(f'{ref}: missing Japanese reviews: {sorted(published - set(pages))}')
            missing = set(pages) - published
            if missing:
                raise ValueError(f'{ref}: not published in Japanese: {sorted(missing)}')
