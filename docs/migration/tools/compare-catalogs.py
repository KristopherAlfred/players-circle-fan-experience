#!/usr/bin/env python3
"""Compare sanitized catalog arrays; never prints definitions or record contents."""
import argparse
import json
from pathlib import Path


def compare(expected, actual):
    def index(rows):
        result = {}
        for row in rows:
            key = (row['kind'], row['key'])
            if key in result:
                raise ValueError(f'Duplicate catalog key: {key}')
            result[key] = row['hash']
        return result
    left, right = index(expected), index(actual)
    return {
        'missing': [list(k) for k in sorted(left.keys() - right.keys())],
        'unexpected': [list(k) for k in sorted(right.keys() - left.keys())],
        'changed': [list(k) for k in sorted(left.keys() & right.keys()) if left[k] != right[k]],
    }


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('expected', type=Path)
    parser.add_argument('actual', type=Path)
    args = parser.parse_args()
    result = compare(json.loads(args.expected.read_text()), json.loads(args.actual.read_text()))
    print(json.dumps(result, indent=2))
    raise SystemExit(1 if any(result.values()) else 0)
