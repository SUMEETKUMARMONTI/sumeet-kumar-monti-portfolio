import { StudyHelp } from "./StudyHelp";
import { FlagProblem } from "./privacy";
import { Share } from "./sharing";
import { lazy, Suspense } from "react";
const CodePad = lazy(() => import("./editor"));
import { useLayoutEffect, useEffect, useRef, useState } from "react";
import { Timer } from "lucide-react";
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { api, type Attempt, type Report } from "./api";
export function Test({
  a,
  previous,
  onChange,
  back,
  go,
}: {
  a: Attempt;
  previous?: number | null;
  onChange: (a: Attempt) => void;
  back: () => void;
  go: (i: number) => void;
}) {
  const [index, jump] = useState(0),
    [answers, set] = useState(a.answers),
    [clock, time] = useState(0),
    [status, msg] = useState(""),
    [busy, lock] = useState(false);
  const q = a.items[index],
    path = "attempts/" + a.id,
    code = ["SQL", "CODE"].includes(q.kind);
  const [source, edit] = useState(""),
    [language, lang] = useState(q.kind === "SQL" ? "SQL" : "Python");
  const pending = useRef(Promise.resolve());
  useEffect(() => {
    let valid = true;
    msg("");
    edit("");
    lang(q.kind === "SQL" ? "SQL" : "Python");
    if (code && !a.report)
      api<{ source: string; language: string }[]>(
        path + "/drafts/" + q.id,
      ).then((rows) => {
        if (valid && rows.length) {
          edit(rows[0].source);
          lang(rows[0].language);
        }
      });
    return () => {
      valid = false;
    };
  }, [q.id]);
  function saveCode(source: string, language: string) {
    if (!source.trim()) return;
    msg("Saving…");
    pending.current = pending.current
      .then(() =>
        api(path + "/drafts", "PUT", {
          question: q.id,
          source,
          language,
          submit: false,
        }),
      )
      .then(() => msg("Draft saved"))
      .catch(() => msg("Draft save failed"));
  }
  async function submit() {
    lock(true);
    try {
      await pending.current;
      onChange(await api<Attempt>(path + "/submit", "POST"));
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    if (a.report) return;
    const tick = () => {
      let left = Math.ceil((Date.parse(a.expires) - Date.now()) / 1000);
      time(Math.max(0, left));
      if (left <= 0) {
        clearInterval(t);
        submit();
      }
    };
    const t = setInterval(tick, 1000);
    tick();
    return () => clearInterval(t);
  }, [a.report]);
  function answer(value: string) {
    set({ ...answers, [q.id]: value });
    msg("Saving…");
    pending.current = pending.current
      .then(() => api(path + "/" + q.id, "PUT", { value }))
      .then(() => msg("Saved"))
      .catch(() => msg("Could not save. Retry before leaving."));
  }
  async function execute(final: boolean) {
    lock(true);
    msg("Running in Judge0…");
    try {
      const r = await api<{ passed: number; total: number; feedback: string }>(
        path + "/execute",
        "POST",
        { question: q.id, source, language, submit: final },
      );
      msg(r.passed + " / " + r.total + " passed. " + r.feedback);
      if (final) {
        if (a.items.length === 1) await submit();
        else
          set({
            ...answers,
            [q.id]: r.passed === r.total ? "Passed" : "Failed",
          });
      }
    } catch (e) {
      msg((e as Error).message);
    } finally {
      lock(false);
    }
  }
  useLayoutEffect(() => {
    if (a.report || code || busy) return;
    function key(e: KeyboardEvent) {
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.repeat ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      if (e.key === "ArrowLeft") jump(Math.max(0, index - 1));
      else if (e.key === "ArrowRight")
        jump(Math.min(a.items.length - 1, index + 1));
      else if (/^[1-4]$/.test(e.key) && q.choices[+e.key - 1])
        answer(q.choices[+e.key - 1]);
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  if (a.report)
    return (
      <>
        <div className="between">
          <h1>{a.kind} report</h1>
          <button onClick={back}>Close</button>
        </div>
        {a.kind === "Assessment" ? (
          <Results previous={previous} r={a.report} go={go} />
        ) : (
          <h2>{a.report.score.toFixed(1)}% correct</h2>
        )}
        {a.kind === "Assessment" && <Share id={a.id} />}
        <h2>Answer review</h2>
        {a.items.map((x) => (
          <section className="panel" key={x.id}>
            <small>
              {x.correct ? "CORRECT" : "REVIEW"} · {x.skill}
            </small>
            <h3>{x.prompt}</h3>
            <p>Your answer · {a.answers[x.id] || "Skipped"}</p>
            <StudyHelp
              attempt={a.id}
              item={x}
              submitted={["Passed", "Failed"].includes(a.answers[x.id])}
            />
            {!x.correct && (
              <button
                className="link"
                onClick={async () => {
                  await api("entries", "POST", {
                    title: x.prompt,
                    body: x.explanation,
                    kind: "Bookmark",
                  });
                  msg("Saved to bookmarks");
                }}
              >
                Bookmark
              </button>
            )}
            {!x.correct && (
              <button
                onClick={() => {
                  sessionStorage.mistake =
                    JSON.stringify(x) +
                    " Your answer " +
                    (a.answers[x.id] || "Skipped");
                  go(6);
                }}
              >
                Explain with mentor
              </button>
            )}
          </section>
        ))}
        {status && <div className="toast">{status}</div>}
      </>
    );
  return (
    <div className="exam">
      <div className="between examhead">
        <h2>
          {a.kind} · {index + 1} / {a.items.length}
        </h2>
        <b>
          <Timer />
          {Math.floor(clock / 60)}:{String(clock % 60).padStart(2, "0")}
        </b>
        <button
          onClick={async () => {
            await pending.current;
            back();
          }}
        >
          Save & exit
        </button>
      </div>
      <progress
        aria-label="Questions answered"
        value={Object.keys(answers).length}
        max={a.items.length}
      />
      <section className={code ? "panel lab" : "panel"}>
        <div>
          <small>
            {q.skill} · {q.difficulty}
          </small>
          <h2 className="whitespace-pre-wrap">{q.prompt}</h2>
          <FlagProblem prompt={q.prompt} />
        </div>
        <div className="min-w-0">
          {code ? (
            <>
              <select
                aria-label="Programming language"
                value={language}
                onChange={(e) => {
                  lang(e.target.value);
                  saveCode(source, e.target.value);
                }}
              >
                {q.kind === "SQL" ? (
                  <option>SQL</option>
                ) : (
                  <>
                    <option>Python</option>
                    <option>Java</option>
                  </>
                )}
              </select>
              <Suspense fallback={<p>Loading editor…</p>}>
                <CodePad
                  language={language}
                  value={source}
                  change={(value) => {
                    edit(value);
                    saveCode(value, language);
                  }}
                />
              </Suspense>{" "}
              <p>
                Nonempty drafts save to your account. Submitted code goes to the
                configured Judge0 sandbox.
              </p>
              <div className="row">
                <button disabled={busy} onClick={() => execute(false)}>
                  Run sample
                </button>
                <button
                  disabled={busy}
                  className="primary"
                  onClick={() => execute(true)}
                >
                  Submit for grading
                </button>
                {a.items.length === 1 && (
                  <button disabled={busy} onClick={submit}>
                    Skip & finish
                  </button>
                )}
              </div>
            </>
          ) : q.choices.length ? (
            q.choices.map((c, i) => (
              <button
                key={c}
                aria-pressed={answers[q.id] === c}
                className={"quick " + (answers[q.id] === c ? "active" : "")}
                onClick={() => answer(c)}
              >
                {"ABCD"[i]} · {c}
              </button>
            ))
          ) : (
            <input
              aria-label="Your answer"
              placeholder="Exact term, ignoring case"
              value={answers[q.id] || ""}
              onChange={(e) => answer(e.target.value)}
            />
          )}
          <p aria-live="polite">{status}</p>
        </div>
      </section>
      {(!code || a.items.length > 1) && (
        <>
          <div className="between">
            <button disabled={!index} onClick={() => jump(index - 1)}>
              Previous
            </button>
            {index < a.items.length - 1 && (
              <button onClick={() => jump(index + 1)}>Next</button>
            )}
            <button
              disabled={busy}
              className="primary"
              onClick={() => {
                if (
                  Object.keys(answers).length === a.items.length ||
                  confirm("Submit with unanswered questions?")
                )
                  submit();
              }}
            >
              Submit
            </button>
          </div>
          <p>
            {code
              ? ""
              : q.choices.length
                ? "Use 1–4 to answer and ← → to move. "
                : ""}
            {Object.keys(answers).length} answered
          </p>
          <div className="palette">
            {a.items.map((x, i) => (
              <button
                key={x.id}
                aria-current={i === index ? "step" : undefined}
                aria-label={
                  "Question " +
                  (i + 1) +
                  (answers[x.id] ? ", answered" : ", unanswered")
                }
                className={
                  i === index ? "primary" : answers[x.id] ? "active" : ""
                }
                onClick={() => jump(i)}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
function Results({
  r,
  go,
  previous,
}: {
  previous?: number | null;
  r: Report;
  go: (i: number) => void;
}) {
  return (
    <>
      <div className="panel">
        <h2>
          {r.score.toFixed(1)}% · {r.level}
        </h2>
        <p>
          {!r.mandatoryPassed && "Mandatory skill gap · "}Estimated study time{" "}
          {r.weeks} weeks
        </p>
        {previous != null ? (
          <p>
            Previous {previous.toFixed(1)}% → Now {r.score.toFixed(1)}% ·{" "}
            {r.score > previous ? "+" : ""}
            {(r.score - previous).toFixed(1)} points
          </p>
        ) : (
          <p>Retake this assessment to compare results.</p>
        )}
        {previous != null && r.score > previous && (
          <p className="milestone" role="status">
            ★ Personal progress · You improved on your last assessment.
          </p>
        )}
        <h3>Top priorities</h3>
        <p>{r.priorities.join(" · ") || "All thresholds met"}</p>
        <h3>Strengths</h3>
        <p>{r.strengths.join(" · ") || "Keep practising"}</p>
        <button className="primary" onClick={() => go(3)}>
          Plan study time
        </button>
      </div>
      <section className="panel">
        <h2>Current vs required</h2>
        <p>Indigo · current score &nbsp; Slate · required score</p>
        <ResponsiveContainer width="100%" height={330}>
          <RadarChart data={r.skills} outerRadius="70%">
            <PolarGrid />
            <PolarAngleAxis
              dataKey="skill"
              tickFormatter={(_, i) => String(i + 1)}
              tick={{ fill: "var(--text)" }}
            />
            <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
            <Radar
              dataKey="required"
              stroke="var(--comparison)"
              fillOpacity={0}
              strokeDasharray="5 3"
              isAnimationActive={false}
            />
            <Radar
              dataKey="score"
              stroke="var(--series)"
              fill="var(--series)"
              fillOpacity={0.24}
              isAnimationActive={false}
            />
            <Tooltip contentStyle={{ background: "var(--card)" }} />
          </RadarChart>
        </ResponsiveContainer>
        {r.skills.map((s, i) => (
          <div className="gapline" key={s.skill}>
            <div className="between">
              <span>
                {i + 1}. {s.skill}
                {s.mandatory ? " *" : ""}
              </span>
              <b>
                {s.score.toFixed(1)} / {s.required}%
              </b>
            </div>
            <div>
              <div style={{ width: s.score + "%" }} />
              <i style={{ left: s.required + "%" }} />
            </div>
          </div>
        ))}
      </section>
    </>
  );
}
