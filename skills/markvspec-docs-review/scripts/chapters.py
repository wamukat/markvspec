"""Prepare a blinded Japanese chapter trial from a committed public edition."""
import argparse
from pathlib import Path
import re
import secrets
import subprocess

from editions import menu_pages, source_menu


def git(*args):
    return subprocess.check_output(['git', *args], encoding='utf-8')


def material(ref, drop, merge):
    commit = git('rev-parse', '--verify', '--end-of-options', ref + '^{commit}').strip()
    menu = source_menu(git, commit, 'ja')
    if not menu:
        raise ValueError('No public Japanese menu at this revision')
    pages = {p: git('show', f'{commit}:docs/ja/{p}.md') for p in menu_pages(menu)}
    for page in drop:
        del pages[page]
    if merge:
        source, target = merge
        if source == target or target not in pages:
            raise ValueError('Choose two different public pages')
        pages[target] += '\n' + re.sub(r'\A# [^\n]+\n', '', pages.pop(source))
    if not pages:
        raise ValueError('Empty trial')
    # Keep visible link labels and examples, hide paths and coverage comments.
    for body in pages.values():
        body = re.sub(r'^<!-- (?:markvspec-(?:coverage|generated):|Generated from ).*?-->[ \t]*$', '', body, flags=re.M)
        body = re.sub(r'^<div id=.*$', '', body, flags=re.M)
        yield re.sub(r'!?\[([^\]\n]*)\]\([^)\n]*\)', r'\1', body)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('ref')
    parser.add_argument('dest', type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--drop', nargs='+', default=[])
    mode.add_argument('--merge', nargs=2, metavar=('FROM', 'INTO'))
    args = parser.parse_args()
    try:
        bodies = list(material(args.ref, args.drop, args.merge))
    except (KeyError, ValueError) as error:
        parser.error(f'Invalid trial or unknown page: {error}')
    secrets.SystemRandom().shuffle(bodies)
    args.dest.mkdir(parents=True, exist_ok=False)
    for number, body in enumerate(bodies, 1):
        (args.dest / f'{number:03}.md').write_text(body, encoding='utf-8')


if __name__ == '__main__':
    main()
