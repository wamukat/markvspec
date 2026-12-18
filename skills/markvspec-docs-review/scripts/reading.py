"""Present anonymous reading packets in order, without task prompts."""
import hashlib
import json
from pathlib import Path
import sys


def digest(data):
    return hashlib.sha256(json.dumps(data, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def step(root, answers=None):
    packets = json.loads((root / 'packets.json').read_text())
    previous = digest(packets)
    if not isinstance(packets, dict) or not packets or any(
        not isinstance(parts, list) or len(parts) < 2
        or not all(isinstance(s, str) and s.strip() for s in parts)
        for parts in packets.values()
    ):
        raise ValueError('need an opening and continuation for every document')
    for i in range(max(map(len, packets.values()))):
        current = {k: v[i] for k, v in packets.items() if i < len(v)}
        record = root / f'{i}.json'
        if not record.exists():
            if answers is None:
                return current
            validate(current, answers)
            with record.open('x') as f:
                json.dump(dict(previous=previous, answers=answers), f, ensure_ascii=False)
            answers = None
        saved = json.loads(record.read_text())
        validate(current, saved['answers'])
        if saved['previous'] != previous:
            raise ValueError('changed input or answer')
        previous = digest(saved)
    if answers is not None:
        raise ValueError('already complete')
    return previous


def validate(pages, answers):
    if pages.keys() != answers.keys() or any(not isinstance(x, str) or not x.strip()
                                             for x in answers.values()):
        raise ValueError('one observation per document required')


if __name__ == '__main__':
    mode, directory = sys.argv[1:]
    if mode not in ('read', 'save', 'check'):
        raise SystemExit('read|save|check DIRECTORY')
    output = step(Path(directory), json.load(sys.stdin) if mode == 'save' else None)
    if isinstance(output, dict):
        if mode == 'check':
            raise SystemExit('incomplete')
        for key, value in output.items():
            print(f'\n===== {key} =====\n{value}')
    else:
        print(output)
