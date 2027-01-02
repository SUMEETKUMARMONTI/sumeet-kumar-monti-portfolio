import { useState } from "react";
import { Bug, Lightbulb, CheckCircle2, ArrowRight } from "lucide-react";
const cases = [
  [
    "Java",
    "Missing the last score",
    "for (int i = 0; i < scores.length - 1; i++) {\n  total += scores[i];\n}",
    "[4, 7] → expected 11, got 4",
    "Which index is the last valid one?",
    "i < scores.length",
    "i <= scores.length",
    "i < scores.length / 2",
    "The last index is length − 1. A strict comparison with length includes it without stepping past the array.",
  ],
  [
    "Python",
    "A growing shortlist",
    "def shortlist(name, names=[]):\n    names.append(name)\n    return names",
    'After shortlist("A"), shortlist("B") should return ["B"].',
    "When is the default list created?",
    "Return names.copy()",
    "Default to None and create a fresh list when names is None",
    "Sort names before returning",
    "Python evaluates a default argument once at function definition. Copying the return value leaves the shared default mutated.",
  ],
  [
    "SQL",
    "Unassigned interviews",
    "SELECT id FROM interviews\nWHERE mentor_id = NULL;",
    "A row with no mentor should be included.",
    "How does SQL handle unknown values?",
    "mentor_id <> NULL",
    "mentor_id = 0",
    "mentor_id IS NULL",
    "Equality with NULL evaluates to unknown. IS NULL tests for a missing value directly.",
  ],
  [
    "Java",
    "Rounded average",
    "int sum = 9, count = 2;\ndouble avg = sum / count;",
    "Expected 4.5, got 4.0",
    "Check the operand types before assignment.",
    "(double) (sum / count)",
    "(double) sum / count",
    "Math.round(sum / count)",
    "Cast before division. Integer division discards the fraction before it can be assigned to a double.",
  ],
  [
    "SQL",
    "Duplicate applicants",
    "SELECT COUNT(candidate_id)\nFROM applications;",
    "IDs 4, 4, 9 → expected 2 unique candidates, got 3",
    "Count distinct values inside the aggregate.",
    "COUNT(DISTINCT candidate_id)",
    "COUNT(*)",
    "SELECT DISTINCT COUNT(candidate_id) FROM applications",
    "DISTINCT inside COUNT removes duplicate identifiers before the count. Outside it only deduplicates result rows.",
  ],
  [
    "Python",
    "Skipping adjacent zeros",
    "for x in values:\n    if x == 0:\n        values.remove(x)",
    "[0, 0, 3] → expected [3], got [0, 3]",
    "Removing a value shifts later elements left.",
    "Sort before looping",
    "Replace remove(x) with pop()",
    "values[:] = [x for x in values if x != 0]",
    "Build the filtered sequence first. Slice assignment updates the original list without changing it during iteration.",
  ],
];
const answers = [0, 1, 2, 1, 0, 2];
const key = "preppath.debug.v1";
function load() {
  try {
    const ids = JSON.parse(localStorage.getItem(key) || "[]");
    return cases
      .map((_, i) => i)
      .filter((i) => Array.isArray(ids) && ids.includes(i));
  } catch {
    return [];
  }
}
export function DebugLab({ sample = false }: { sample?: boolean }) {
  const [done, save] = useState<number[]>(() => (sample ? [] : load())),
    [i, set] = useState(() =>
      Math.max(
        0,
        cases.findIndex((_, n) => !done.includes(n)),
      ),
    ),
    [pick, answer] = useState(-1),
    [hint, reveal] = useState(false),
    [memory, warn] = useState(false);
  const [lang, title, code, test, clue, ...options] = cases[i];
  const right = pick === answers[i];
  function jump(n: number) {
    set(n);
    answer(-1);
    reveal(false);
  }
  function choose(n: number) {
    answer(n);
    if (n === answers[i] && !done.includes(i)) {
      const next = [...done, i];
      save(next);
      try {
        if (!sample) localStorage.setItem(key, JSON.stringify(next));
      } catch {
        warn(true);
      }
    }
  }
  const next = cases.findIndex((_, n) => !done.includes(n));
  return (
    <div className="debug">
      <div className="phRow">
        <small>PATCH THE BUG</small>
        <strong>{done.length}/6 solved</strong>
      </div>
      <div className="caseMap">
        {cases.map(([l, t], n) => (
          <button
            key={t}
            title={t}
            aria-label={
              l + " challenge " + (n + 1) + (done.includes(n) ? " solved" : "")
            }
            aria-pressed={i === n}
            onClick={() => jump(n)}
          >
            {done.includes(n) ? <CheckCircle2 size={17} /> : n + 1}
          </button>
        ))}
      </div>
      <h3>{title}</h3>
      <div className="snippet">
        <div>
          <Bug size={16} /> {lang}
        </div>
        <pre>{code}</pre>
      </div>
      <p>
        <strong>Failing test</strong> · {test}
      </p>
      <div className="phRow">
        <b>Choose the fix</b>
        <button onClick={() => reveal(!hint)} aria-expanded={hint}>
          <Lightbulb size={16} />
          {hint ? "Hide hint" : "Hint"}
        </button>
      </div>
      {hint && <p>{clue}</p>}
      {options.slice(0, 3).map((o, n) => (
        <button
          key={o}
          className="phOption"
          disabled={right}
          data-state={pick === n ? (right ? "right" : "wrong") : ""}
          onClick={() => choose(n)}
        >
          <b>{"ABC"[n]}</b>
          {o}
        </button>
      ))}
      <div role="status">
        {pick !== -1 && (
          <div className="phFeedback">
            {right ? (
              <>
                <strong>
                  {next === -1 ? "All six solved!" : "Fix accepted"}
                </strong>
                <p>{options[3]}</p>
                <button
                  className="phGo"
                  onClick={() => jump(next === -1 ? (i + 1) % 6 : next)}
                >
                  {next === -1 ? "Practise again" : "Next bug"}
                  <ArrowRight size={16} />
                </button>
              </>
            ) : (
              <>Try another fix. {clue}</>
            )}
          </div>
        )}
      </div>
      <p>
        {memory ? "Session only · " : ""}Answer-key practice · No code is
        executed.{" "}
        <a
          href={"mailto:sumeetkrm07@gmail.com?subject=Debug%20Lab%20" + (i + 1)}
        >
          Report a problem
        </a>
      </p>
    </div>
  );
}
