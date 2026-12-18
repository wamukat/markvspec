"""Compare repeated blind first choices or severity labels with a private key."""
import json
import sys
from pathlib import Path


def compare(key, runs):
    if not isinstance(key, dict) or not key or len(runs) < 2:
        raise ValueError("provide a nonempty key and at least two runs")
    if any(not isinstance(run, dict) or set(run) != set(key) for run in runs):
        raise ValueError("missing or extra tasks")
    rows = []
    for task, expected in key.items():
        answers = [run[task] for run in runs]
        if not all(isinstance(value, str) and value.strip() for value in [expected, *answers]):
            raise ValueError(f"{task}: invalid choice")
        rows.append(dict(task=task, expected=expected, answers=answers,
                         unanimous=len(set(answers)) == 1,
                         matched=sum(a == expected for a in answers)))
    return dict(tasks=len(rows), runs=len(runs),
                unanimous=sum(row['unanimous'] for row in rows),
                matched=sum(row['matched'] for row in rows),
                judgments=len(rows) * len(runs), details=rows)


def unique(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("duplicate task")
    return result


if __name__ == '__main__':
    paths = [Path(arg).resolve() for arg in sys.argv[1:]]
    if len(paths) < 3 or len(set(paths)) != len(paths):
        sys.exit("usage: repeat.py key.json run1.json run2.json [more distinct files...]")
    key, *runs = [json.loads(p.read_text(encoding="utf-8"), object_pairs_hook=unique) for p in paths]
    report = compare(key, runs)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    sys.exit(int(report["matched"] != report["judgments"]))
