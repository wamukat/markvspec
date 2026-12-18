"""Check evidence for the additional practical tasks, separately from reading scores."""
import argparse
import json
from pathlib import Path

SEARCH_TOPICS = {'states', 'templates', 'scenarios', 'validation', 'history', 'preview'}

# Each field records a decision and the observation that supports it.
FIELDS = {
    'review': ('accept', 'reject', 'correction'),
    'repeat': ('inputs', 'deliverables', 'failure'),
    'search': ('goal', 'term'),
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def text(value):
    return isinstance(value, str) and bool(value.strip())


def expected(plan):
    require(isinstance(plan, dict) and set(plan) - {'locales'} == {'scope', *FIELDS}, 'Incomplete plan')
    scope = plan['scope']
    require(scope in ('change', 'audit', 'release'), 'Unknown scope')
    locales = plan.get('locales', ['ja', 'en'])
    require(isinstance(locales, list) and locales and all(x in ('ja','en') for x in locales)
            and len(locales) == len(set(locales)), 'Invalid locales')
    tasks = {}
    for kind, fields in FIELDS.items():
        items = plan[kind]
        if text(items):
            require(scope == 'change', f'{scope} requires {kind}')
            continue
        require(isinstance(items, dict) and items, f'Missing tasks for {kind}')
        if kind == 'search' and scope != 'change':
            missing = SEARCH_TOPICS - items.keys()
            require(not missing, f'Missing search topics: {sorted(missing)}')
        for name, languages in items.items():
            require(text(name) and '/' not in name and isinstance(languages, dict)
                    and languages.keys() == set(locales), f'{kind}/{name}: specify {locales}')
            active = False
            for lang, goal in languages.items():
                key = f'{kind}/{name}/{lang}'
                if isinstance(goal, dict) and set(goal) == {'skip'}:
                    require(scope == 'change' and text(goal['skip']), f'{key}: invalid exclusion')
                    continue
                require(text(goal), f'{key}: missing goal')
                active = True
                tasks[key] = fields
            require(active, f'{kind}/{name}: no languages')
    return tasks


def compare(plan, rounds):
    tasks = expected(plan)
    require(1 <= len(rounds) <= 3, 'Supply one initial assessment or two to three revisions')
    issues = []
    for record in rounds:
        require(isinstance(record, dict) and text(record.get('revision'))
                and set(record) == {'revision', *tasks}, 'Check revision and planned task IDs')
        for key, fields in tasks.items():
            row = record[key]
            label = f"{record['revision']} {key}"
            require(isinstance(row, dict) and set(row) == {'artifact', *fields}
                    and text(row['artifact']), f'{label}: check fields and artifact')
            for field in fields:
                pair = row[field]
                require(isinstance(pair, list) and len(pair) == 2
                        and type(pair[0]) is int and pair[0] in (0, 1) and text(pair[1]),
                        f'{label}/{field}: missing observation or invalid decision')
    for key, fields in tasks.items():
        for field in fields:
            values = [record[key][field][0] for record in rounds]
            if values[-1] == 0:
                issues.append((key, field, values))
    return issues


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('plan', type=Path)
    parser.add_argument('records', nargs='+', type=Path)
    args = parser.parse_args()
    try:
        plan = json.loads(args.plan.read_text(encoding='utf-8'))
        rounds = [json.loads(p.read_text(encoding='utf-8')) for p in args.records]
        issues = compare(plan, rounds)
    except (ValueError, OSError) as error:
        parser.error(str(error))
    print(' → '.join(r['revision'] for r in rounds))
    for kind in FIELDS:
        print(kind, plan[kind] if text(plan[kind]) else len(plan[kind]))
    for key, field, values in issues:
        print(key, field, values)
    raise SystemExit(int(bool(issues)))
