export const roles = [
  "SDE",
  "Java Developer",
  "Full Stack Developer",
  "Python Developer",
];
// Each exercise includes a concrete deliverable and a check the learner can perform.
export const drills = [
  [
    "DSA",
    "arrays|algorithms|data structures|dsa|leetcode",
    "Find two costs that add to a budget in a single pass. Test [3,3] with a budget of 6.",
    "Look up the complement before inserting each value. Return two distinct indices. Explain why the map trades O(n) space for expected O(n) time.",
  ],
  [
    "SQL",
    "sql|postgresql|mysql|queries",
    "List every applicant and their interview count, including applicants with no interviews. Sketch the tables and write the query.",
    "Start from applicants, LEFT JOIN interviews on applicant ID and group by applicant ID. COUNT(interviews.id) returns zero for a missing match. COUNT(*) would count the outer row.",
  ],
  [
    "Java",
    "java|jvm|jdk",
    "Design an immutable Employee key for a HashMap. What happens if the ID changes after insertion?",
    "Use a final ID and consistent equals and hashCode based on it. A changed hash can send lookups to a different bucket. Test two separate keys with the same ID.",
  ],
  [
    "React",
    "react|reactjs|react.js|jsx",
    "A search page shows results for the previous query. Reproduce with a slow first request, then fix the race.",
    "Cancel the earlier fetch with AbortController in effect cleanup or ignore stale responses. Debouncing alone cannot guarantee response order.",
  ],
  [
    "Python",
    "python|pandas",
    "Write a function that collects items into an optional list. Call it twice without passing a list.",
    "Use None as the default and allocate a list inside the function. A default [] is allocated once, so a later call may see earlier items.",
  ],
  [
    "Spring Boot",
    "spring|spring boot|springboot",
    "Design a money transfer service where the credit fails after the debit. How do you test rollback?",
    "Place both writes in one transaction on a Spring-managed service. Throw an unchecked exception after the first write and verify unchanged balances in a new transaction.",
  ],
  [
    "REST APIs",
    "api|apis|http|rest|restful",
    "A client retries a timed-out order request. Prevent two orders and explain what the retry returns.",
    "Use a client idempotency key scoped to the user. Enforce uniqueness atomically, retain the original result and reject reuse with a different payload.",
  ],
  [
    "DBMS",
    "dbms|database|databases|indexing",
    "Speed up a query that filters by customer and sorts by order date. Explain how to verify the improvement.",
    "Try a composite index on customer ID and order date. Compare query plans on representative data. Mention the write and storage cost.",
  ],
  [
    "JavaScript",
    "javascript|typescript|js|es6",
    "Predict the output of a synchronous log, a zero-delay timer and a resolved promise callback queued after the timer.",
    "Synchronous code runs first, then the promise microtask, then the timer task. Confirm in a browser and explain why zero delay does not mean immediate.",
  ],
  [
    "OOP",
    "oop|oops|object oriented",
    "Replace a growing chain of payment-method conditions with a design that supports a new provider.",
    "Define a payment interface. Inject the implementation into checkout, then test checkout with a fake provider. Explain why composition keeps the caller independent.",
  ],
  [
    "Git",
    "git|github",
    "A bad commit reached the shared main branch. Describe a safe recovery that preserves teammates’ work.",
    "Use git revert to create a compensating commit. Run tests and review the change before merging. Avoid rewriting shared history.",
  ],
  [
    "Projects",
    "projects|portfolio|project",
    "Give a 90-second project walkthrough. Name the user problem, one decision you owned and one failure you fixed.",
    "Include a reproducible example, one trade-off and a result you can demonstrate. If you have no metric, show the working flow.",
  ],
  [
    "HR interview",
    "behavioral|behavioural|communication|teamwork",
    "Record a one-minute answer about a time you missed a deadline. Explain what you changed afterwards.",
    "State the situation, your responsibility, the action you took and the result. Be specific about your contribution and avoid blaming teammates.",
  ],
  [
    "Aptitude",
    "aptitude|reasoning|quantitative",
    "A team finishes 40% of a job in 6 days. At the same rate, how many more days will it need?",
    "The full job takes 6 / 0.4 = 15 days. Subtract 6 elapsed days to get 9 days remaining.",
  ],
  [
    "FastAPI",
    "fastapi|fast api",
    "Design a request model for a product with a positive price. What happens with an invalid price?",
    "Use a Pydantic model with a numeric Field constrained by gt=0. FastAPI validates the request before the handler and normally returns 422 for invalid data.",
  ],
  [
    "Django",
    "django",
    "An endpoint lists posts and each author. Identify and fix an N+1 query problem.",
    "Measure query count, then use select_related('author') for the foreign key. Verify that adding posts no longer adds one query per author.",
  ],
  [
    "OS",
    "operating systems|threads|concurrency",
    "Two threads increment a counter and the result is too low. Trace a failing execution.",
    "Both threads can read the same old value before writing. Protect the full read-modify-write with a lock or use an atomic increment.",
  ],
  [
    "Computer Networks",
    "networking|networks|tcp|dns",
    "Explain what happens between typing an HTTPS URL and receiving the first byte on a fresh HTTP/1.1 connection.",
    "Cover DNS resolution, TCP connection, TLS handshake with certificate verification, HTTP request and the start of the response. Explain how reuse changes the sequence.",
  ],
  [
    "Reasoning",
    "reasoning",
    "A precedes B. C follows B. Write the only possible order.",
    "A, B, C. Combine A before B with B before C.",
  ],
  [
    "Verbal ability",
    "verbal ability",
    "Correct this sentence and explain why. The list of bugs are long.",
    "The list of bugs is long. The subject is the singular noun list.",
  ],
  [
    "Debugging",
    "debugging",
    "A search fails on an empty list. How would you investigate?",
    "Reproduce with an empty list, trace the first invalid index, fix the boundary and keep the case as a regression test.",
  ],
  [
    "Programming",
    "programming",
    "Trace x = 1 through three repetitions of x = 2*x + 1.",
    "3, 7, 15. Each step uses the updated value.",
  ],
] as const;
const paths = [
  [0, 9, 7, 1, 16, 17],
  [2, 5, 9, 1, 6, 0],
  [3, 8, 6, 1, 7, 0],
  [4, 14, 1, 6, 0, 15],
];
export function recommend(role: number, text: string, gaps: string[]) {
  const matched = drills.flatMap((d, i) =>
    new RegExp(
      "(?:^|[^a-z0-9])(" + d[1].replaceAll(".", "\\.") + ")(?=$|[^a-z0-9])",
      "i",
    ).test(text)
      ? [i]
      : [],
  );
  const weak = gaps
    .map((g) =>
      drills.findIndex(
        (d) =>
          d[0].toLowerCase() === (g === "APIs" ? "REST APIs" : g).toLowerCase(),
      ),
    )
    .filter((i) => i >= 0);
  const ordered = [
    ...new Set([...matched, ...weak, ...paths[role], 11, 12, 13]),
  ];
  return ordered
    .map((id) => ({
      id,
      reason:
        [
          matched.includes(id) && "Job description",
          weak.includes(id) && "Below target",
        ]
          .filter(Boolean)
          .join(" + ") || "Role practice",
      rank: (matched.includes(id) ? 2 : 0) + (weak.includes(id) ? 1 : 0),
    }))
    .sort((a, b) => b.rank - a.rank);
}
export function day(offset = 0) {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() + offset))
    .toISOString()
    .slice(0, 10);
}

// One all-day event per study date. No alarm or external calendar access.
export function calendar(
  role: number,
  sessions: { id: number; date: string; done: boolean }[],
) {
  const days = new Map<string, string[]>();
  for (const { date, id, done } of sessions) {
    if (!done) days.set(date, [...(days.get(date) || []), drills[id][0]]);
  }
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PrepPath//Study Planner//EN",
  ];
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z/, "Z");
  for (const [date, topics] of days) {
    const start = date.replaceAll("-", "");
    lines.push(
      "BEGIN:VEVENT",
      "UID:prep-" + role + "-" + start + "@preppath.local",
      "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + start,
      "SUMMARY:PrepPath - " + topics.length * 15 + " min - " + roles[role],
      "DESCRIPTION:Practise " + topics.join(" / "),
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  // Event text is restricted to the ASCII role and skill names above.
  return (
    lines.map((line) => line.match(/.{1,72}/g)!.join("\r\n ")).join("\r\n") +
    "\r\n"
  );
}
export function crash(
  days: number,
  index: number,
  perDay: number,
  ids: number[],
) {
  const remaining = days - Math.floor(index / perDay);
  if (remaining === 1)
    return {
      id: index % 2 ? 12 : 11,
      reason: "Final rehearsal · project and HR",
    };
  if (remaining <= 3)
    return {
      id: ids[index % Math.min(3, ids.length)],
      reason: "Timed recall · priority gaps",
    };
  const size = days === 7 ? 4 : days === 15 ? 7 : ids.length;
  return {
    id: ids[index % Math.min(ids.length, size)],
    reason:
      days === 7
        ? "High priority only"
        : days === 15
          ? "Core practice"
          : "Build foundations",
  };
}
export function jobRole(title: string) {
  return roles[
    /full[ -]?stack/i.test(title)
      ? 2
      : /python/i.test(title)
        ? 3
        : /\bjava\b/i.test(title)
          ? 1
          : 0
  ];
}
