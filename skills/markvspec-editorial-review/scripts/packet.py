"""Prepare staged, unlabelled MarkVSpec Markdown for a fresh reader."""
import argparse
import re
from pathlib import Path


def split_page(raw):
    lines, heads, sections = [], [], []
    fence = None
    comment = False
    for line in raw.splitlines():
        if fence:
            lines.append(line)
            if re.fullmatch(r' {0,3}' + fence[0] + '{' + str(len(fence)) + r',}\s*', line):
                fence = None
            continue
        if comment:
            if '-->' in line:
                comment = False
                line = line.split('-->', 1)[1]
            else:
                continue
        if line.lstrip().startswith('<!--'):
            comment = '-->' not in line
            if comment:
                continue
            line = line.split('-->', 1)[1]
        if re.fullmatch(r'\s*<div id="[^"]*"></div>\s*', line):
            continue
        start = re.match(r'^ {0,3}(`{3,}|~{3,})', line)
        if start:
            fence = start.group(1)
        if re.match(r'^ {0,3}#{1,6}\s', line):
            heads.append(line)
            if line.lstrip().startswith('## '):
                sections.append(len(lines))
        lines.append(line)
    if fence or comment:
        raise ValueError('Unclosed block')
    end = sections[1] if len(sections) > 1 else min(12, len(lines))
    return '\n'.join(heads), '\n'.join(lines[:end]), '\n'.join(lines)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('output', type=Path)
    ap.add_argument('paths', nargs='+', type=Path)
    args = ap.parse_args()
    pages = [split_page(p.read_text(encoding='utf-8')) for p in args.paths]
    args.output.mkdir(parents=True, exist_ok=False)
    for name, parts in zip(('headings', 'opening', 'body'), zip(*pages)):
        dest = args.output / name
        dest.mkdir()
        for number, part in enumerate(parts, 1):
            (dest / f'{number}.md').write_text(part + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
