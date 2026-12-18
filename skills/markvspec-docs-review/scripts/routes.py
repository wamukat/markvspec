"""Check independent navigation evidence against a predeclared set of journeys."""
import json
import sys
from pathlib import Path


def require(condition, message):
    if not condition:
        raise ValueError(message)


def fields(row, names):
    for name in names.split():
        require(isinstance(row.get(name), str) and row[name].strip(), f'{name} 欠測')


def check(plan, records):
    fields(plan, 'top goal')
    roles = plan['roles']
    require(isinstance(roles, list) and len(set(roles)) == len(roles)
            and 'free' in roles and 'next' in roles
            and set(roles) <= {'free', 'next', 'next2'}, '必須役')
    require(set(records) == set(roles), '役の欠測または余分な記録')
    readers = set()
    for role in roles:
        log = records[role]
        fields(log, 'reader kind first result')
        require(log['reader'] not in readers, '担当重複')
        readers.add(log['reader'])
        require(log['kind'] in ('ai', 'human'), '観察区分')
        steps = log['steps']
        require(isinstance(steps, list) and steps, '操作欠測')
        page = plan['top']
        for step in steps:
            fields(step, 'from can expect label to outcome why')
            require(step['from'] == page, f'{page} からの操作欠測')
            page = step['to']
            require(step['outcome'] in ('direct', 'required', 'optional'),
                    f'{role} {page} 中断または未判定')
            if role != 'free':
                fields(step, 'body menu')
                require(step['control'] == 'next', '別経路で代替')
        require(page == plan['goal'] and log['result'] == 'reached',
                f'{role} 成果未確認')


def main(plan, records):
    require(isinstance(plan, dict) and plan and set(plan) == set(records),
            '条件の欠測または不一致')
    failed = False
    for key, case in plan.items():
        try:
            check(case, records[key])
        except (KeyError, ValueError, TypeError, AttributeError) as error:
            print(key, '保留', error)
            failed = True
        else:
            print(key, '記録あり。実画面・根拠と照合する')
    return int(failed)


if __name__ == '__main__':
    sys.exit(main(*(json.loads(Path(p).read_text()) for p in sys.argv[1:])))
