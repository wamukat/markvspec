"""Check task coverage against the current checkout. Never infer success from text."""
import csv
import json
from pathlib import Path
import re
import subprocess
import sys

from users import ROOT, catalog
from editions import MENU, japanese, menu_pages


def page_sets(expected, pending):
    pages = {lang: expected.copy() for lang in ('ja', 'en')}
    for item in pending:
        lang, page = item['locale'], item['page']
        if (lang not in pages or any(page in names for names in pages.values())
                or item['reader'] not in ('A', 'B', 'C', 'D', 'E')
                or any(not item[key].strip() for key in ('type', 'goal', 'precondition', 'success'))
                or any(len(item[key]) != 5 or not all(s.strip() for s in item[key])
                       for key in ('tasks', 'key'))):
            raise ValueError(f'Invalid unpaired review: {page}')
        pages[lang].add(page)
    return pages


def japanese_inventory(root, menu, tasks):
    pages = set(menu_pages(menu))
    # Retained sources outside these roots are not published.
    files = {p.relative_to(root).with_suffix('').as_posix()
             for folder in ('manual', 'reference', 'concepts')
             for p in (root / folder).rglob('*.md')}
    if files != pages or set(tasks) != pages:
        raise ValueError(f'Japanese menu vs files: {sorted(files ^ pages)}, '
                         f'menu vs tasks: {sorted(set(tasks) ^ pages)}')
    return pages


def cli_example(lang, name, source):
    command = r'npx @markvspec/cli@\S+ '
    if lang == 'ja':
        command = r'(?:' + command + r'|(?:npx )?markvspec )'
    return re.search(r'(?m)^[ \t]*' + command + re.escape(name[4:]) + r'(?=\s|$)', source)


def check_practice(row, source):
    if not row['goal_ja'].strip() or not row['evidence_ja'].strip() or row['evidence_ja'] not in source:
        raise ValueError(f"{row['feature']}: check Japanese task and evidence in {row['practice_ja']}")


def inventory():
    users = catalog()
    expected = {p for p in users if p != 'extension'}
    available = page_sets(expected, json.loads((ROOT/'full/unpaired.json').read_text()))
    for lang, required in available.items():
        if lang == 'ja':
            available[lang] = japanese_inventory(Path('docs/ja'), json.loads(Path(MENU).read_text()), japanese()[1])
            continue
        root = Path('docs') / lang
        pages = {str(p.relative_to(root).with_suffix('')) for p in root.rglob('*.md')
                 if 'maintainers' not in p.parts}
        if pages != required:
            raise ValueError(f'{lang} page mismatch: {pages ^ required}')
    if not Path('packages/vscode-extension/README.md').is_file():
        raise ValueError('Missing extension README')
    sections = json.loads(subprocess.check_output([
        'node', '--input-type=module', '-e',
        'import {grammarSectionDefinitions as defs} from "./packages/core/dist/grammar-definition.js";'
        'console.log(JSON.stringify(defs.map(d=>d.kind)))']))
    commands = json.loads(Path('packages/vscode-extension/package.json').read_text())['contributes']['commands']
    features = set(sections) | {c['command'].split('.')[-1] for c in commands}
    with (ROOT/'full/workflows.tsv').open() as f:
        rows = list(csv.DictReader(f, delimiter='\t'))
    usage = Path('packages/cli/src/index.ts').read_text().split('Usage:\n', 1)[1].split(chr(96), 1)[0]
    cli = {'cli:' + line.strip().split('markvspec ', 1)[1].split(' <', 1)[0]
           for line in usage.splitlines() if line.strip().startswith('markvspec ')}
    if not cli:
        raise ValueError('No CLI usage found')
    features.update(cli)
    seen = set()
    for row in rows:
        name = row['feature']
        if (name in seen or not name or not row['goal'].strip()
                or row['practice_ja'] not in available['ja'] or row['practice'] not in expected or row['lookup'] not in available['en']
                or (row.get('lookup_ja') or row['lookup']) not in available['ja']):
            raise ValueError(row)
        check_practice(row, Path(f"docs/ja/{row['practice_ja']}.md").read_text())
        if name.startswith('cli:'):
            for lang in ('ja', 'en'):
                page = row['practice_ja'] if lang == 'ja' else row['practice']
                example = Path(f"docs/{lang}/{page}.md")
                if name not in cli or not cli_example(lang, name, example.read_text()):
                    raise ValueError(f'{name} missing or obsolete in {example}')
        seen.add(name)
    if features - seen:
        raise ValueError(f'Unmapped features: {features - seen}')
    print(f"{len(available['ja'])} ja, {len(available['en'])} en + extension, {len(sections)} sections, "
          f'{len(commands)} commands, {len(cli)} CLI tasks, {len(rows)} workflows')


def compare(rounds):
    """Each JSON file represents the same frozen task IDs, one per language."""
    if not rounds or not rounds[0]:
        raise ValueError('Missing tasks')
    flags = []
    for index, results in enumerate(rounds):
        if results.keys() != rounds[0].keys():
            raise ValueError('Task mismatch')
        for key, record in results.items():
            checks, evidence = record['checks'], record['evidence']
            if (not isinstance(checks, list) or len(checks) != 5
                    or not isinstance(evidence, list) or len(evidence) != 5
                    or any(x is not None and (type(x) is not int or x not in (0, 1)) for x in checks)
                    or all(x is None for x in checks)
                    or not all(isinstance(e, str) and e.strip() for e in evidence)
                    or not record['route'].strip()):
                raise ValueError(f'Incomplete evidence: {key}')
            if index != len(rounds) - 1:
                continue
            for pos, value in enumerate(checks):
                prior = [r[key]['checks'][pos] for r in rounds[:-1]]
                if value == 0 or any((x is None) != (value is None) for x in prior):
                    flags.append((key, pos + 1, prior, value))
    return flags


if __name__ == '__main__':
    inventory()
    if sys.argv[1:]:
        issues = compare([json.loads(Path(arg).read_text()) for arg in sys.argv[1:]])
        for issue in issues:
            print(*issue)
        sys.exit(int(bool(issues)))
