"""Cross-check the generated fixtures with independent expected values."""

from seed import questions, req, targets
import json, collections

assert len(targets) == 36
for k, *_ in targets:
    rows = [row for row in req if row[0] == k]
    assert sum(r[2] for r in rows) == 100
    ready = set()
    while len(ready) < len(rows):
        previous = len(ready)
        for _, s, w, d, t, m, h, p, e in rows:
            if not p or set(p.split(",")) <= ready:
                ready.add(s)
        assert len(ready) > previous
items = collections.defaultdict(list)
for q in questions:
    s, t, d, kind, p, choices, a, why, status, source, tests = q
    items[kind].append(q)
    if kind == "MCQ":
        assert choices.count(a) == 1 and len(set(choices)) == 4 and why
        if s == "Reasoning":
            nums = json.loads(p.split("pattern ")[1].split(" ...")[0])
            differences = [v - u for u, v in zip(nums, nums[1:])]
            if len(set(differences)) == 1:
                expected = nums[-1] + differences[-1]
            elif differences[-1] - differences[-2] == 2:
                expected = nums[-1] + differences[-1] + 2
            else:
                expected = nums[-1] * nums[-1] // nums[-2]
            assert int(a) == expected
        elif s == "Aptitude":
            import re

            values = list(map(int, re.findall(r"\d+", p)))
            if "discount" in p:
                expected = values[0] - values[0] * values[1] // 100
            elif "workers" in p:
                expected = values[0] * values[1] // 6
            elif "mean" in p:
                expected = sum(values) // len(values)
            elif "train" in p:
                expected = values[0] * values[1] // 60
            else:
                expected = values[0] * values[1] * values[2] // 100
            assert int(a) == expected
assert len(items["MCQ"]) == 630


def refs(n):
    f, g = 0, 1
    fac = 1
    for v in range(1, n + 1):
        fac *= v
        f, g = g, f + g
    return [
        sum(range(n + 1)),
        fac,
        bin(n).count("1"),
        n * (n + 1) * (2 * n + 1) // 6,
        int(n**0.5),
        int(n in (2, 3, 5, 7, 11)),
        f,
        len([j for j in range(1, n + 1) if n % j == 0]),
        sum(range(1, 2 * n, 2)),
        len(str(fac)) - len(str(fac).rstrip("0")),
    ]


def words(s):
    from collections import Counter

    c = Counter(s)
    longest = max(n for n in range(1, len(s) + 1) if any(x * n in s for x in c))
    return [
        "".join(reversed(s)),
        sum(c[v] for v in "aeiou"),
        len(c),
        "".join(x * c[x] for x in sorted(c)),
        int(all(s[i] == s[-i - 1] for i in range(len(s)))),
        "".join(c),
        longest,
        next((x for x in c if c[x] == 1), "-"),
        s[1:] + s[:1],
        sorted(s)[0],
    ]


def arrays(line):
    a = list(map(int, line.split()))
    b = sorted(a)
    c = sorted(set(a))
    prod = 1
    best = last = a[0]
    missing = 1
    for n in a:
        prod *= n
    for n in a[1:]:
        last = max(n, n + last)
        best = max(last, best)
    while missing in a:
        missing += 1
    gcd = max([i for i in range(1, 10) if all(x % i == 0 for x in a)]) if any(a) else 0
    return [
        sum(b),
        b[0],
        b[-1],
        b[-1] - b[0],
        len([x for x in b if not x % 2]),
        len([x for x in b if x < 0]),
        max(abs(b[0]), abs(b[-1])),
        len(c),
        c[-2] if len(c) > 1 else "NONE",
        a.index(b[-1]),
        gcd,
        prod,
        int(a == b),
        sum(a[i] > a[i - 1] for i in range(1, len(a))),
        best,
        sum(x for i, x in enumerate(a) if i % 2 == 0),
        b[(len(a) + 1) // 2 - 1],
        sum(a.count(v) * (a.count(v) - 1) // 2 for v in c),
        sum(sum(x > v for x in a[:i]) for i, v in enumerate(a)),
        missing,
    ]


for i, q in enumerate(items["CODE"]):
    for case in json.loads(q[-1]):
        x = case["input"]
        actual = (
            refs(int(x))[i]
            if i < 10
            else words(x)[i - 10]
            if i < 20
            else arrays(x)[i - 20]
        )
        assert str(actual) == case["expected"], (i, case)


def sql(rows):
    ids = list(range(1, len(rows) + 1))
    p = [r[2] for r in rows]
    teams = sorted(set(t for i, t, x in rows))
    by = {k: [x for i, t, x in rows if t == k] for k in teams}

    def lines(xs):
        return "\n".join(map(str, xs))

    def group(fn):
        return lines(t + "|" + str(fn(by[t])) for t in teams)

    def byid(fn):
        return lines(str(i) + "|" + str(fn(i, t, x)) for i, t, x in rows)

    return [
        len(rows),
        sum(p),
        min(p),
        max(p),
        len(teams),
        len(set(p)),
        sum(x > 10 for x in p),
        sum(by["A"]),
        p.count(0),
        min(i for i, t, x in rows if t == "B"),
        lines(ids),
        lines(teams),
        lines(sorted(p, reverse=True)),
        lines(sorted(ids, key=lambda i: -p[i - 1])[:2]),
        lines(i for i, t, x in rows if t == "A"),
        lines(i for i, t, x in rows if 5 <= x <= 15),
        group(sum),
        group(len),
        group(min),
        group(max),
        lines(t for t in teams if len(by[t]) >= 2),
        lines(i for i, t, x in rows if x * len(p) > sum(p)),
        sorted(set(p))[-2],
        byid(lambda i, t, x: x * 2),
        byid(lambda i, t, x: sum(p[:i])),
        byid(lambda i, t, x: sorted(set(p), reverse=True).index(x) + 1),
        byid(lambda i, t, x: sum(by[t])),
        lines(i for i, t, x in rows if x == max(p)),
        max(p) - min(p),
        lines(i for i, t, x in rows if x % 2 == 0),
    ]


import ast

for i, q in enumerate(items["SQL"]):
    for case in json.loads(q[-1]):
        rows = ast.literal_eval(case["input"].split("VALUES ")[1].rstrip(";"))
        assert str(sql(rows)[i]) == case["expected"], (i, case)
print("All matrices, MCQ structure, numeric answers and 310 fixtures checked.")
