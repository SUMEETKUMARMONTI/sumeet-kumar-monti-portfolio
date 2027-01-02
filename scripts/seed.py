"""Regenerate before first migration only. Use a new migration for deployed updates."""

import json, random, itertools, collections, pathlib

root = pathlib.Path(__file__).resolve().parent
out = root.parent / "backend/src/main/resources/db/migration"
rng = random.Random(24)
skills = []
questions = []
rows = []


def quote(x):
    if type(x) == list:
        return "array[" + ",".join(map(quote, x)) + "]::text[]"
    if type(x) == str:
        return "'" + x.replace("'", "''") + "'"
    return str(x).lower()


def insert(table, values):
    return (
        "insert into "
        + table
        + " values\n"
        + ",\n".join("(" + ",".join(map(quote, row)) + ")" for row in values)
        + ";\n"
    )


def add(s, t, d, p, a, why, wrong=[], kind="MCQ", tests=[]):
    options = [a, *wrong] if wrong else []
    rng.shuffle(options)
    assert (
        a
        and why
        and (kind != "MCQ" or len(set(options)) == 4 and options.count(a) == 1)
    )
    questions.append(
        (s, t, d, kind, p, options, a, why, "ACTIVE", "Original", json.dumps(tests))
    )


levels = ["Easy", "Medium", "Hard"]
for line in (root / "facts.txt").read_text().splitlines():
    s, *facts = line.split("|")
    skills.append(s)
    pairs = [f.split(":", 1) for f in facts]
    assert len(pairs) == 15
    for i, (term, meaning) in enumerate(pairs):
        others = rng.sample([p for p in pairs if p[0] != term], 3)
        why = f"{term} — {meaning}."
        add(
            s,
            term,
            levels[i // 5],
            f"{s} · Which description fits “{term}”?",
            meaning,
            why,
            [p[1] for p in others],
        )
        add(
            s,
            term,
            levels[i // 5],
            f"{s} · Identify the concept from this clue — {meaning}.",
            term,
            why,
            [p[0] for p in others],
        )
skills += ["Aptitude", "Reasoning"]
for i in range(30):
    n = i + 3
    d = levels[i // 10]
    a, p, w = [
        (
            n * 7,
            f"A ₹{n * 10} item has a 30% discount. Find its final price in rupees.",
            "Multiply the price by 0.70.",
        ),
        (
            2 * n,
            f"{n} workers take 12 days. How many days would six equally productive workers take?",
            "Divide total worker-days by six.",
        ),
        (
            n + 4,
            f"Find the mean of {n}, {n + 3} and {n + 9}.",
            "Sum the three values and divide by three.",
        ),
        (
            6 * n,
            f"A train travels at 72 km/h for {5 * n} minutes. Find km travelled.",
            "Multiply minutes by 72/60.",
        ),
        (
            n * 3,
            f"At 5% simple annual interest on ₹{n * 20}, what is the interest in rupees for 3 years?",
            "Multiply principal by 0.05 and then by three.",
        ),
    ][i % 5]
    add(
        "Aptitude",
        "Quantitative",
        d,
        p,
        str(a),
        w + " Result = " + str(a),
        [str(a + x) for x in (-2, 1, 4)],
    )
    seq, why = [
        (
            [n + j * (j + 1) for j in range(5)],
            "Add successive even numbers starting with two.",
        ),
        ([n * 2**j for j in range(5)], "Double each term."),
        ([n + j * n for j in range(5)], f"Add {n} each time."),
        (
            [n + j * j for j in range(5)],
            "Add successive odd numbers starting with one.",
        ),
        ([n * 3**j for j in range(5)], "Triple each term."),
    ][i % 5]
    add(
        "Reasoning",
        "Series",
        d,
        "Continue the simplest pattern " + str(seq[:-1]) + " ...",
        str(seq[-1]),
        why,
        [str(seq[-1] + x) for x in (-1, 2, 5)],
    )
assert set(collections.Counter(q[0] for q in questions).values()) == {30}
targets = []
req = []
for role, company, b in itertools.product(
    ["SDE", "Full Stack Developer", "Java Developer", "Python Developer"],
    ["Mass Hiring", "Service-Based", "Startup"],
    range(3),
):
    k = len(targets) + 1
    targets.append((k, role, company, ["₹20–25k", "₹25–30k", "₹30–40k"][b]))
    stack = {
        "SDE": ["Java"],
        "Full Stack Developer": [
            "HTML",
            "CSS",
            "JavaScript",
            "React",
            "Java",
            "Spring Boot",
        ],
        "Java Developer": ["Java", "Spring Boot"],
        "Python Developer": ["Python", "FastAPI"],
    }[role]
    core = ["DSA", "SQL", "OOP", "DBMS"] + stack
    names = core + [
        "Git",
        "OS",
        "Computer Networks",
        "REST APIs",
        "Projects",
        "Aptitude",
        "Reasoning",
        "Verbal Ability",
        "HR Interview",
    ]

    def units(s):
        return (6 + b if s in core else 2) + (
            4
            if s
            in {
                "Mass Hiring": ["Aptitude", "Reasoning", "Verbal Ability"],
                "Service-Based": ["SQL", "OOP", stack[0]],
                "Startup": ["Projects", "REST APIs", "Git", "DSA"],
            }[company]
            else 0
        )

    weights = [100 * units(s) / sum(map(units, names)) for s in names]
    floor = [int(x) for x in weights]
    for i in sorted(range(len(names)), key=lambda i: floor[i] - weights[i])[
        : 100 - sum(floor)
    ]:
        floor[i] += 1
    assert sum(floor) == 100
    for s, w in zip(names, floor):
        mandatory = s in core or company == "Startup" and s == "Projects"
        pre = {
            "Spring Boot": "Java,OOP",
            "FastAPI": "Python",
            "SQL": "DBMS",
            "React": "HTML,CSS,JavaScript",
            "Projects": "Git,REST APIs",
            "CSS": "HTML",
        }.get(s, "")
        req.append(
            (
                k,
                s,
                w,
                levels[
                    min(2, max(0, b + int(company == "Startup") - int(not mandatory)))
                ],
                50 + 10 * mandatory + 8 * b + 3 * (company == "Startup"),
                mandatory,
                2 * w + 3 * b,
                pre,
                True,
            )
        )
(out / "V3__estimates.sql").write_text(
    insert("targets", targets) + insert("requirements", req)
)
for s, t, d, _, p, opts, a, why, *rest in questions[::30]:
    add(s, t, d, f"{s} · Give the term for {a}.", t, why, kind="SHORT")
for index, topic in enumerate(
    [
        "an unexpected release failure",
        "a missed estimate",
        "a changing specification",
        "a disagreement on design",
        "a teammate needing help",
        "a difficult code review",
        "a confusing customer report",
        "a new framework",
        "a tight deadline",
        "a data quality issue",
    ]
):
    for focus, guide in [
        ("Describe your role in", "State your responsibility and constraints."),
        (
            "How did you prioritize during",
            "Explain urgency, impact and the option you rejected.",
        ),
        (
            "How did you communicate during",
            "Identify the audience, channel and feedback loop.",
        ),
        (
            "How did you measure recovery from",
            "Give a baseline and a specific observable outcome.",
        ),
        (
            "What would you change after",
            "Name one prevention measure and how to verify it.",
        ),
    ]:
        add(
            "HR Interview",
            topic,
            levels[index % 3],
            focus + " " + topic + "?",
            guide,
            "Use a real example. " + guide,
            kind="INTERVIEW",
        )
for s, t, d, _, p, opts, a, why, *rest in questions[:570:10]:
    add(
        s,
        t,
        d,
        f"Explain {t} in {s}. Give an example and a limitation.",
        why,
        why + " Relate it to a concrete use case.",
        kind="INTERVIEW",
    )


def dump(version, qs):
    assert len(set(q[4] for q in qs)) == len(qs)
    (out / version).write_text(
        insert(
            "questions(skill,topic,difficulty,kind,prompt,choices,answer,explanation,status,source,tests)",
            qs,
        )
    )


dump("V4__questions.sql", questions)
print(collections.Counter(q[3] for q in questions))
(out / "V6__resources.sql").write_text(
    insert(
        "resources(provider,skill,level,language,kind,url)",
        [line.split("|") for line in (root / "resources.tsv").read_text().splitlines()],
    )
)
# Only fixed, authored reference functions run here. Never read student source.
import math, sqlite3

problems = []


def problem(name, fn, why, inputs):
    tests = [dict(input=str(x), expected=str(fn(x))) for x in inputs]
    assert all(t["expected"] for t in tests)
    prompt = (
        name
        + ". Read one line from stdin and print only the answer. Example input "
        + tests[0]["input"]
        + " → "
        + tests[0]["expected"]
    )
    add(
        "DSA",
        name,
        levels[len(problems) % 3],
        prompt,
        "Passed",
        why,
        kind="CODE",
        tests=tests,
    )
    problems.append(tests)


for name, fn, why in [
    (
        "Print the sum from 1 to n",
        lambda n: n * (n + 1) // 2,
        "Pair opposite ends and divide the product by two.",
    ),
    (
        "Compute n factorial",
        math.factorial,
        "Multiply from 1 through n starting at one.",
    ),
    ("Count set bits of n", int.bit_count, "Repeatedly clear the lowest set bit."),
    (
        "Sum squares from 1 through n",
        lambda n: sum(i * i for i in range(n + 1)),
        "Accumulate i times i for each value.",
    ),
    (
        "Find the largest square root integer not exceeding the real square root of n",
        math.isqrt,
        "Binary search for the last integer whose square fits.",
    ),
    (
        "Print 1 for prime n and 0 otherwise",
        lambda n: int(n > 1 and all(n % i for i in range(2, math.isqrt(n) + 1))),
        "Check factors through the square root and exclude values below two.",
    ),
    (
        "Find the nth Fibonacci number with F0=0 and F1=1",
        lambda n: [0, 1, 2, 13, 144][[0, 1, 3, 7, 12].index(n)],
        "Keep the previous two terms and advance n times.",
    ),
    (
        "Count positive divisors of n or print 0 for zero",
        lambda n: sum(n % i == 0 for i in range(1, n + 1)),
        "Count exact divisors from one through n.",
    ),
    (
        "Print the sum of the first n positive odd numbers",
        lambda n: n * n,
        "The first n odd numbers sum to a square.",
    ),
    (
        "Print the number of trailing zeros in n factorial",
        lambda n: sum(n // (5**i) for i in range(1, 6)),
        "Count factors of five, including higher powers.",
    ),
]:
    problem(name + " for integer 0 ≤ n ≤ 12", fn, why, [7, 0, 1, 3, 12])
for name, fn, why in [
    (
        "Reverse the text",
        lambda s: s[::-1],
        "Traverse from the last position to the first.",
    ),
    (
        "Count vowels a e i o u",
        lambda s: sum(c in "aeiou" for c in s),
        "Test membership in a vowel set.",
    ),
    ("Count distinct letters", lambda s: len(set(s)), "Insert characters into a set."),
    (
        "Sort letters in ascending order",
        lambda s: "".join(sorted(s)),
        "Emit a frequency table in alphabet order.",
    ),
    (
        "Print 1 if the text is a palindrome and 0 otherwise",
        lambda s: int(s == s[::-1]),
        "Compare symmetric positions.",
    ),
    (
        "Remove repeated letters preserving first occurrences",
        lambda s: "".join(dict.fromkeys(s)),
        "Append a character only on its first visit.",
    ),
    (
        "Find the longest run length of equal adjacent letters",
        lambda s: max(len(list(g)) for _, g in itertools.groupby(s)),
        "Reset the run length on every character change.",
    ),
    (
        "Print the first nonrepeated letter or - if none",
        lambda s: next((c for c in s if s.count(c) == 1), "-"),
        "Build counts before scanning left to right.",
    ),
    (
        "Rotate the text left by one position",
        lambda s: s[1:] + s[0],
        "Append the first character after the suffix.",
    ),
    (
        "Print the alphabetically smallest letter",
        min,
        "Maintain the minimum encountered so far.",
    ),
]:
    problem(
        name + " for a nonempty lowercase English word",
        fn,
        why,
        ["banana", "a", "abba", "xyz", "aeiou"],
    )


def arr(s):
    return list(map(int, s.split()))


for name, fn, why in [
    ("Sum the values", sum, "Accumulate every item."),
    (
        "Find the minimum",
        min,
        "Keep the smaller of the current minimum and each value.",
    ),
    ("Find the maximum", max, "Track the largest seen value."),
    ("Find the range", lambda a: max(a) - min(a), "Subtract minimum from maximum."),
    (
        "Count even values",
        lambda a: sum(x % 2 == 0 for x in a),
        "Count zero remainders modulo two.",
    ),
    (
        "Count strictly negative values",
        lambda a: sum(x < 0 for x in a),
        "Exclude zero.",
    ),
    (
        "Find the largest absolute value",
        lambda a: max(map(abs, a)),
        "Compare magnitudes.",
    ),
    (
        "Count distinct values",
        lambda a: len(set(a)),
        "Use a set to discard duplicates.",
    ),
    (
        "Find the second largest distinct number or NONE",
        lambda a: sorted(set(a))[-2] if len(set(a)) > 1 else "NONE",
        "Track two different maxima.",
    ),
    (
        "Find the first index of the maximum using zero-based indexing",
        lambda a: a.index(max(a)),
        "Update the index only on strict improvement.",
    ),
    (
        "Find the greatest common divisor of all values as a nonnegative integer",
        lambda a: math.gcd(*a),
        "Fold Euclid’s algorithm over the list.",
    ),
    ("Compute the product", math.prod, "Begin at one and multiply each factor."),
    (
        "Print 1 for nondecreasing order and 0 otherwise",
        lambda a: int(a == sorted(a)),
        "Check every adjacent pair.",
    ),
    (
        "Count strict adjacent increases",
        lambda a: sum(x < y for x, y in zip(a, a[1:])),
        "Count neighboring pairs in ascending order.",
    ),
    (
        "Print the maximum nonempty contiguous sum",
        lambda a: max(
            sum(a[i:j]) for i in range(len(a)) for j in range(i + 1, len(a) + 1)
        ),
        "At each value decide whether to extend or restart the segment.",
    ),
    (
        "Print the sum at zero-based even indices",
        lambda a: sum(a[::2]),
        "Step from index zero in increments of two.",
    ),
    (
        "Print the lower median",
        lambda a: sorted(a)[(len(a) - 1) // 2],
        "After sorting, choose index floor((length-1)/2).",
    ),
    (
        "Count pairs of indices i less than j with equal values",
        lambda a: sum(x == y for x, y in itertools.combinations(a, 2)),
        "Each occurrence pairs with all earlier equal values.",
    ),
    (
        "Count inversions",
        lambda a: sum(x > y for x, y in itertools.combinations(a, 2)),
        "Count earlier larger elements for each index.",
    ),
    (
        "Find the smallest missing positive integer",
        lambda a: next(i for i in range(1, len(a) + 2) if i not in a),
        "Test set membership starting at one.",
    ),
]:
    problem(
        name + " for 1 to 6 space-separated integers between -9 and 9",
        lambda s: fn(arr(s)),
        why,
        ["4 -2 4 0 1", "-5", "1 2 3 5", "0 0", "-4 -3 -1", "2 1 1 4 3"],
    )
queries = """Count rows|count(*)
Sum all points|sum(points)
Return the smallest points value|min(points)
Return the highest points value|max(points)
Count distinct teams|count(distinct team)
Count distinct point totals|count(distinct points)
Count scores strictly above 10|count(*) where points>10
Sum points for team A|sum(points) where team='A'
Count zero scores|count(*) where points=0
Return the smallest id in team B|min(id) where team='B'
List ids in ascending order|id order by id
List team names once each alphabetically|distinct team order by team
List points descending including duplicates|points order by points desc
List top two ids by points descending then id ascending|id order by points desc,id limit 2
List ids of team A in increasing order|id where team='A' order by id
List ids with scores from 5 through 15 inclusive in increasing id order|id where points between 5 and 15 order by id
List team and total points per team alphabetically|team,sum(points) group by team order by team
List team and count per team alphabetically|team,count(*) group by team order by team
List team and minimum points per team alphabetically|team,min(points) group by team order by team
List team and maximum points per team alphabetically|team,max(points) group by team order by team
List teams with at least two members alphabetically|team group by team having count(*)>=2 order by team
List ids above the overall average in increasing order|id where points>(select avg(points) from scores) order by id
Return second largest distinct points|distinct points order by points desc limit 1 offset 1
List id and twice its points by ascending id|id,points*2 order by id
List id and cumulative points by ascending id|id,sum(points) over(order by id) order by id
List id and dense rank by points descending, output by ascending id|id,dense_rank() over(order by points desc) order by id
List id and team total by ascending id|id,sum(points) over(partition by team) order by id
List ids tied for highest points in ascending order|id where points=(select max(points) from scores) order by id
Return maximum minus minimum points|max(points)-min(points)
List ids with even points in ascending order|id where points%2=0 order by id"""
import re

for i, line in enumerate(queries.splitlines()):
    title, q = line.split("|")
    sql = (
        "select "
        + re.sub(r" (where|group by|order by) ", r" from scores \1 ", q, count=1)
        if " " in q and any(w in q for w in (" where ", " group by ", " order by "))
        else "select " + q + " from scores"
    )
    if " over(" in q:
        sql = "select " + q.replace(") order by id", ") from scores order by id")
    tests = []
    for values in [
        "(1,'A',10),(2,'B',15),(3,'A',15),(4,'B',0)",
        "(1,'B',2),(2,'A',7),(3,'C',20),(4,'C',20),(5,'A',0)",
        "(1,'A',18),(2,'B',0),(3,'B',6)",
    ]:
        setup = (
            "CREATE TABLE scores(id INTEGER PRIMARY KEY,team TEXT,points INTEGER); INSERT INTO scores VALUES "
            + values
            + ";"
        )
        with sqlite3.connect(":memory:") as db:
            db.executescript(setup)
            expected = "\n".join("|".join(map(str, row)) for row in db.execute(sql))
            assert expected
            tests.append(dict(input=setup, expected=expected))
    add(
        "SQL",
        title,
        levels[i // 10],
        "SQLite · "
        + title
        + ". Table scores(id INTEGER PRIMARY KEY, team TEXT, points INTEGER). Sample rows "
        + tests[0]["input"].split("VALUES ")[1]
        + " Expected output "
        + tests[0]["expected"],
        "Passed",
        "Reference query — " + sql,
        kind="SQL",
        tests=tests,
    )
assert len(problems) == 40 and len(queries.splitlines()) == 30
dump("V7__sandbox.sql", questions[-70:])
print("Reference fixtures", sum(len(json.loads(q[-1])) for q in questions[-70:]))
