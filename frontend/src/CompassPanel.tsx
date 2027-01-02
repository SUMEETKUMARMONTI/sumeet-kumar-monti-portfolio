import { useEffect, useState } from "react";
import {
  Search,
  Share2,
  ChevronRight,
  Flame,
  CheckCircle2,
  Medal,
} from "lucide-react";
import { drills } from "./plan";
export type Log = {
  days: Record<number, number[]>;
  saved: number[];
  wrong: number[];
  due?: Record<number, { day: number; step: number }>;
  plan?: { day: number; ids: number[] };
  skills?: Record<string, [number, number]>;
};
type Diagnostic = { estimate: number | null; gaps: { topic: string }[] };
function getResult(): Diagnostic | null {
  try {
    return (
      JSON.parse(sessionStorage.getItem("quick-result") || "null")?.result ||
      null
    );
  } catch {
    return null;
  }
}
const links = [
  ["Hiring tracks & timed mock drives", "#tracks"],
  ["Study plan & crash course", "#planner"],
  ["Placement toolkit", "#toolkit"],
  ["Practice studio", "#practice"],
  ["SQL practice", "#sample"],
];
export function CompassPanel({
  data,
  sample,
  demo,
  today,
  count,
  open,
  search,
  due,
}: {
  data: Log;
  sample: boolean;
  demo: (v: boolean) => void;
  today: number;
  count: number;
  open: (t: number) => void;
  search: (s: string) => void;
  due: number;
}) {
  const [result, set] = useState(getResult),
    [query, type] = useState(""),
    [copied, msg] = useState("");
  useEffect(() => {
    function refresh() {
      set(getResult());
      demo(false);
      msg("");
    }
    window.addEventListener("quick-complete", refresh);
    return () => window.removeEventListener("quick-complete", refresh);
  }, []);
  const score = sample ? 60 : result?.estimate;
  const activity = Array.from({ length: 28 }, (_, i) => today - 27 + i);
  const visits = (d: number) =>
    sample ? [0, 3, 1, 0, 2, 5, 4][d % 7] : data.days[d]?.length || 0;
  let streak = 0;
  while (streak < 28 && visits(today - (visits(today) ? 0 : 1) - streak))
    streak++;
  const skills: Record<string, [number, number]> = sample
    ? { Java: [3, 4], SQL: [1, 4], Reasoning: [2, 3] }
    : data.skills || {};
  const rows = Object.entries(skills).sort(
    (a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1],
  );
  const weak = [
    ...new Set([
      ...(sample ? [] : result?.gaps?.map((g) => g.topic) || []),
      ...rows.filter(([, v]) => v[0] < v[1]).map(([topic]) => topic),
    ]),
  ].slice(0, 3);
  const badges = [
    count === 5 && "Daily five",
    streak >= 3 && "Three days",
    rows.length >= 3 && "Explorer",
    rows.some(([, v]) => v[0] >= 5) && "Five correct",
  ].filter(Boolean);
  const report =
    "PrepPath · Quick Check estimate " +
    score +
    "% · " +
    new Date().toLocaleDateString() +
    "\nFocus: " +
    (weak.join(", ") || "Continue practice") +
    "\nPractice estimate only.";
  function start() {
    document.querySelector<HTMLButtonElement>(".startQuick")?.click();
  }
  return (
    <div className="compass">
      <div className="finder">
        <Search size={18} />
        <input
          aria-label="Search PrepPath"
          placeholder="Search skills, questions and tools"
          value={query}
          onChange={(e) => type(e.target.value)}
        />
        <button
          onClick={() => {
            demo(!sample);
            msg("");
          }}
        >
          {sample ? "Exit demo" : "Try demo"}
        </button>
      </div>
      {query.trim() && (
        <div className="found">
          {links
            .filter(([l]) => l.toLowerCase().includes(query.toLowerCase()))
            .map(([l, h]) => (
              <a key={h} href={h} onClick={() => type("")}>
                {l}
              </a>
            ))}
          <button
            onClick={() => {
              search(query.trim());
              type("");
            }}
          >
            Search practice bank for “{query.slice(0, 40)}” →
          </button>
        </div>
      )}
      {sample && (
        <p role="status">
          Sample dashboard · These numbers are illustrative. Your practice
          history is unchanged.
        </p>
      )}
      <div className="journey">
        <div className="readiness">
          <span
            style={{
              background:
                "conic-gradient(#74e0c9 " + (score ?? 0) + "%,#384976 0)",
            }}
          >
            <b>{score == null ? "—" : score + "%"}</b>
          </span>
          <div>
            <strong>Quick Check</strong>
            <p>
              {score == null
                ? "Get a starting estimate"
                : "Rough readiness · this tab"}
            </p>
            <button onClick={sample ? () => demo(false) : start}>
              {sample
                ? "Leave demo"
                : score == null
                  ? "Start check"
                  : "View result"}{" "}
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
        <div>
          <strong>Today’s plan</strong>
          <button onClick={() => open(0)}>
            <CheckCircle2 size={16} />
            Daily five · {count}/5
          </button>
          <button onClick={() => open(2)}>
            Review due · {sample ? data.wrong.length : due}
          </button>
          <button
            onClick={() => (weak.length && !sample ? search(weak[0]) : open(4))}
          >
            {weak.length && !sample
              ? "Practise " + weak[0]
              : "Rehearse an interview"}{" "}
            →
          </button>
        </div>
        <div>
          <strong>
            <Flame size={17} /> {streak}
            {streak === 28 ? "+" : ""} day streak
          </strong>
          <div className="heat">
            {activity.map((d) => {
              const note =
                new Date(d * 86400000).toISOString().slice(0, 10) +
                " · " +
                visits(d) +
                " questions";
              return (
                <i
                  key={d}
                  role="img"
                  aria-label={note}
                  title={note}
                  style={{
                    opacity: visits(d)
                      ? Math.min(1, 0.32 + visits(d) * 0.14)
                      : 0.1,
                  }}
                />
              );
            })}
          </div>
          <p>Last 28 days · dark means more</p>
        </div>
      </div>
      <details>
        <summary>Skill map & badges · {rows.length} topics</summary>
        <p>
          Practice accuracy includes retries.{" "}
          {weak.length
            ? "Focus next on " + weak.join(", ")
            : "Answer questions to reveal priorities."}
        </p>
        {rows.map(([k, [hits, total]]) => (
          <div className="mastery" key={k}>
            <span>{k}</span>
            <progress max={total} value={hits} />
            <span>
              {hits}/{total}
            </span>
          </div>
        ))}
        <p>
          <Medal size={17} />
          {sample
            ? "Explorer · sample"
            : badges.join(" · ") ||
              "Complete the daily five to earn your first badge."}
        </p>
        {!sample && score != null && (
          <details>
            <summary>Preview shareable report</summary>
            <pre>{report}</pre>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(report);
                  msg("Copied. Share only with people you choose.");
                } catch {
                  msg("Select and copy the preview manually.");
                }
              }}
            >
              <Share2 size={16} />
              Copy report
            </button>
            <p role="status">{copied}</p>
          </details>
        )}
      </details>
    </div>
  );
}
export function Match() {
  const [cv, set] = useState(""),
    [jd, job] = useState("");
  const matches = (text: string) =>
    drills.filter((d) =>
      new RegExp(
        "(?:^|[^a-z0-9])(" + d[1].replaceAll(".", "\\.") + ")(?=$|[^a-z0-9])",
        "i",
      ).test(text),
    );
  const have = matches(cv),
    need = matches(jd),
    missing = need.filter((d) => !have.includes(d));
  return (
    <details className="match">
      <summary>Résumé & job description match</summary>
      <p>
        Local keyword check. Nothing is uploaded or saved. Remove personal
        details.
      </p>
      <textarea
        aria-label="Résumé text"
        maxLength={15000}
        placeholder="Paste résumé skills and projects"
        value={cv}
        onChange={(e) => set(e.target.value)}
      />
      <textarea
        aria-label="Job description text"
        maxLength={15000}
        placeholder="Paste job requirements"
        value={jd}
        onChange={(e) => job(e.target.value)}
      />
      {cv.trim() && jd.trim() && (
        <>
          <strong>
            {need.length
              ? need.length -
                missing.length +
                " of " +
                need.length +
                " recognised skills mentioned"
              : "No supported skills recognised"}
          </strong>
          <p>
            {missing.length
              ? "Check your experience with " +
                missing.map((d) => d[0]).join(", ")
              : "Review the requirements manually before applying."}
          </p>
          {missing.slice(0, 3).map((d) => (
            <details key={d[0]}>
              <summary>{d[0]} practice</summary>
              {d[2]}
            </details>
          ))}
        </>
      )}
      <button
        onClick={() => {
          set("");
          job("");
        }}
      >
        Clear text
      </button>
    </details>
  );
}
