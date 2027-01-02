import { standalone } from "./edition";
import { roundBank } from "./rounds";
import { hints } from "./hinglish";
import { useEffect, useState, useRef } from "react";
import { ArrowRight, Timer, X, Flag, Check } from "lucide-react";
import { api } from "./api";
import { roles } from "./plan";
type Question = {
  id: number;
  topic: string;
  prompt: string;
  options: string[];
  reviewed: string;
};
type Submission = { company: string; role: string; answers: number[] };
type Result = {
  estimate: number | null;
  hits: number;
  skipped: number;
  gaps: { topic: string; missed: number; exercise: string; solution: string }[];
  review: {
    question: Question;
    selected: number;
    correct: number;
    explanation: string;
  }[];
};
type Saved = { submission: Submission; result: Result };
type Draft = Submission & { questions: Question[]; end: number; index: number };
const companies = ["Mass hiring", "Service-based", "Startup"];
const draftKey = "quick-check-v1";
const pending = "quick-to-save";
function read<T>(key: string): T | null {
  try {
    return JSON.parse(sessionStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}
export function RoundProblem({ prompt }: { prompt: string }) {
  const item = roundBank.find((k) => k.question.prompt === prompt);
  return item ? <Problem key={item.question.id} q={item.question} /> : null;
}
function Problem({ q }: { q: Question }) {
  if (standalone) return <small>Answer reviewed · {q.reviewed}</small>;
  const [reason, pick] = useState("Incorrect answer"),
    [status, set] = useState("");
  return (
    <div className="issue">
      <span>Answer reviewed · {q.reviewed}</span>
      {status === "Sent" ? (
        <span role="status">Sent for review</span>
      ) : (
        <details>
          <summary>
            <Flag /> Report a problem
          </summary>
          <select
            aria-label="Problem type"
            value={reason}
            onChange={(e) => pick(e.target.value)}
          >
            {[
              "Incorrect answer",
              "Unclear wording",
              "Outdated information",
              "Other",
            ].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
          <button
            disabled={status === "Sending"}
            onClick={async () => {
              set("Sending");
              try {
                await api("quick/report", "POST", { id: q.id, reason });
                set("Sent");
              } catch {
                set("Couldn’t send. Try again.");
              }
            }}
          >
            Send report
          </button>{" "}
          <span role="status">{status}</span>
        </details>
      )}
    </div>
  );
}
function Results({ data }: { data: Saved }) {
  const [hi, toggle] = useState(false);
  const { result: r, submission: s } = data;
  return (
    <div className="quickResults">
      <small>
        {s.company} · {s.role}
      </small>
      <h2>Rough readiness estimate</h2>
      <div className="qscore">
        <div
          className="scoreDonut"
          style={{
            background:
              "conic-gradient(var(--primary) " +
              (r.estimate ?? 0) +
              "%, var(--border) 0)",
          }}
        >
          <b>{r.estimate === null ? "—" : r.estimate + "%"}</b>
        </div>
        <div>
          <b>
            {r.hits} correct · {10 - r.hits - r.skipped} missed · {r.skipped}{" "}
            skipped
          </b>
          <p>
            {r.estimate === null
              ? "Too few answers to estimate. Attempt at least five."
              : "Each correct answer adds 10 points. Skips earn no points."}
          </p>
        </div>
      </div>
      <p>
        This sample covers five topics. It cannot predict hiring outcomes or
        assess live coding and spoken communication. Your full assessment score
        stays separate.
      </p>
      <h3>{r.gaps.length ? "Where to practise first" : "Next step"}</h3>
      {!r.gaps.length && (
        <p>
          {r.skipped
            ? "No mistakes observed in the answers given. Try the skipped topics next."
            : "You answered all ten correctly. Try a timed hiring round next."}
        </p>
      )}
      {r.gaps.map((g, i) => (
        <details key={g.topic} className="gapPractice" open={i === 0}>
          <summary>
            {i + 1}. {g.topic} · {g.missed} missed
          </summary>
          <p>{g.exercise}</p>
          <details>
            <summary>Check your reasoning</summary>
            <p>{g.solution}</p>
          </details>
        </details>
      ))}
      <h3>Review all ten answers</h3>
      <button type="button" aria-pressed={hi} onClick={() => toggle(!hi)}>
        Explanations · {hi ? "Hinglish" : "English"} ⇄
      </button>
      {r.review.map(({ question: q, selected, correct, explanation }, i) => (
        <details key={q.id} className="qreview">
          <summary>
            {i + 1}. {q.topic} ·{" "}
            {selected < 0
              ? "Skipped"
              : selected === correct
                ? "Correct"
                : "Missed"}
          </summary>
          <p>{q.prompt}</p>
          <p>Your answer · {q.options[selected] || "Skipped"}</p>
          <b>Answer · {q.options[correct]}</b>
          <p lang={hi ? "hi-Latn" : "en"}>
            {hi ? hints[q.id - 1] || explanation : explanation}
          </p>
          <Problem q={q} />
        </details>
      ))}
    </div>
  );
}
export function Quick({
  enter,
}: {
  enter: (mode: "login" | "register") => void;
}) {
  const box = useRef<HTMLDialogElement>(null);
  const [role, setRole] = useState(roles[0]),
    [company, setCompany] = useState(companies[0]);
  const [draft, setDraft] = useState(() => read<Draft>(draftKey)),
    [saved, result] = useState(() => read<Saved>("quick-result"));
  const [left, tick] = useState(600),
    [busy, lock] = useState(false),
    [error, warn] = useState("");
  const sending = useRef(false);
  const q = draft?.questions[draft.index];
  function update(d: Draft) {
    setDraft(d);
    sessionStorage.setItem(draftKey, JSON.stringify(d));
  }
  async function begin() {
    lock(true);
    warn("");
    try {
      const questions = standalone
        ? (await import("./standalone"))
            .practice(company, role)
            .review.map((x) => x.question)
        : await api<Question[]>(
            "quick/questions?" + new URLSearchParams({ company, role }),
          );
      tick(600);
      update({
        company,
        role,
        questions,
        answers: Array(10).fill(-1),
        end: Date.now() + 600000,
        index: 0,
      });
    } catch {
      warn("Couldn’t load the check. Reconnect and try again.");
    } finally {
      lock(false);
    }
  }
  async function submit(d: Draft) {
    if (sending.current) return;
    sending.current = true;
    lock(true);
    warn("");
    const submission = { role: d.role, company: d.company, answers: d.answers };
    try {
      const value = {
        submission,
        result: standalone
          ? (await import("./standalone")).practice(
              d.company,
              d.role,
              d.answers,
            )
          : await api<Result>("quick/score", "POST", submission),
      };
      result(value);
      setDraft(null);
      sessionStorage.removeItem(draftKey);
      sessionStorage.setItem("quick-result", JSON.stringify(value));
      window.dispatchEvent(new Event("quick-complete"));
      box.current?.scrollTo(0, 0);
    } catch {
      warn(
        "Couldn’t get your result. Your answers are here. Reconnect and retry.",
      );
    } finally {
      lock(false);
      sending.current = false;
    }
  }
  useEffect(() => {
    if (!draft) return;
    function count() {
      if (!draft) return;
      const t = Math.max(0, Math.ceil((draft.end - Date.now()) / 1000));
      tick(t);
      if (!t && !error) void submit(draft);
    }
    count();
    const id = setInterval(count, 500);
    return () => clearInterval(id);
  }, [draft, error]);
  function reset() {
    sessionStorage.removeItem("quick-result");
    window.dispatchEvent(new Event("quick-complete"));
    sessionStorage.removeItem(pending);
    result(null);
    warn("");
    box.current?.scrollTo(0, 0);
  }
  return (
    <>
      <button
        className="primary startQuick"
        onClick={() => box.current?.showModal()}
      >
        {saved
          ? "View my result"
          : draft
            ? "Resume Quick Check"
            : "Free 10-minute check"}{" "}
        <ArrowRight />
      </button>
      <dialog className="checkBox" aria-label="Quick Check" ref={box}>
        <div className="checkHead">
          <b>Quick Check</b>
          {draft && (
            <span>
              <Timer />
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </span>
          )}
          <button
            aria-label="Close Quick Check"
            onClick={() => box.current?.close()}
          >
            <X />
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {saved ? (
          <>
            <Results data={saved} />
            <div className="qbuttons">
              {!standalone && (
                <>
                  <button
                    className="primary"
                    onClick={() => {
                      sessionStorage.setItem(
                        pending,
                        JSON.stringify(saved.submission),
                      );
                      enter("register");
                    }}
                  >
                    Create account to save
                  </button>
                  <button
                    onClick={() => {
                      sessionStorage.setItem(
                        pending,
                        JSON.stringify(saved.submission),
                      );
                      enter("login");
                    }}
                  >
                    Sign in to save
                  </button>
                </>
              )}
              <button
                onClick={() => {
                  box.current?.close();
                  document.getElementById("tracks")?.scrollIntoView();
                }}
              >
                Try a round
              </button>
              <button onClick={reset}>New check</button>
            </div>
          </>
        ) : draft && q ? (
          <div key={q.id}>
            <small>
              {q.topic} · {draft.index + 1} of 10
            </small>
            <progress
              max={10}
              value={draft.answers.filter((v) => v >= 0).length}
              aria-label="Questions answered"
            />
            <h2>{q.prompt}</h2>
            {q.options.map((o, i) => (
              <button
                className="roundOption"
                key={o}
                disabled={busy || left === 0}
                aria-pressed={draft.answers[draft.index] === i}
                onClick={() => {
                  if (Date.now() >= draft.end) return;
                  const answers = draft.answers.slice();
                  answers[draft.index] = i;
                  update({ ...draft, answers });
                }}
              >
                <b>{"ABC"[i]}</b>
                {o}
              </button>
            ))}
            <div className="roundFoot">
              <button
                disabled={busy || !draft.index}
                onClick={() => update({ ...draft, index: draft.index - 1 })}
              >
                Back
              </button>
              {draft.index === 9 || left === 0 ? (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => submit(draft)}
                >
                  {busy ? "Scoring…" : "See results"}
                </button>
              ) : (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => update({ ...draft, index: draft.index + 1 })}
                >
                  {draft.answers[draft.index] === -1 ? "Skip" : "Next"}
                </button>
              )}
            </div>
            <p>Closing keeps the timer running. Answers stay in this tab.</p>
            <Problem q={q} />
          </div>
        ) : (
          <>
            <small>10 QUESTIONS · NO SIGN-UP</small>
            <h2>What are you preparing for?</h2>
            <p>
              Pick a target for a rough estimate and up to three practice
              priorities. These are sample patterns. Employers vary.
            </p>
            <label>
              Company type
              <select
                value={company}
                onChange={(e) => setCompany(e.target.value)}
              >
                {companies.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Target role
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                {roles.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <p>
              Ten minutes from start. Unanswered questions count as skipped.
              Answers submit automatically when time runs out.
            </p>
            <button className="primary" onClick={begin} disabled={busy}>
              {busy ? "Loading…" : "Start free check"} <ArrowRight />
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
export function QuickAccount() {
  const [request, set] = useState(() => read<Submission>(pending)),
    [saved, show] = useState<Saved | null>(null),
    [error, warn] = useState(false);
  function load() {
    api<Saved>("quick/saved")
      .then(show)
      .catch(() => warn(true));
  }
  useEffect(load, []);
  return (
    <>
      {request && (
        <section className="panel">
          <h2>Save Quick Check to this account?</h2>
          <p>
            {request.company} · {request.role}. This replaces your previous
            Quick Check only.
          </p>
          <button
            className="primary"
            onClick={async () => {
              await api("quick/saved", "PUT", request);
              sessionStorage.removeItem(pending);
              sessionStorage.removeItem("quick-result");
              window.dispatchEvent(new Event("quick-complete"));
              set(null);
              load();
            }}
          >
            Save my result
          </button>
          <button
            onClick={() => {
              sessionStorage.removeItem(pending);
              set(null);
            }}
          >
            Dismiss
          </button>
        </section>
      )}
      {error && (
        <button
          onClick={() => {
            warn(false);
            load();
          }}
        >
          Retry loading Quick Check
        </button>
      )}
      {saved?.result && (
        <details className="panel">
          <summary>Saved Quick Check · {saved.submission.role}</summary>
          <Results data={saved} />
        </details>
      )}
    </>
  );
}
type Issue = { question_id: number; reason: string; reports: number };
export function QuickAdmin() {
  const [data, set] = useState<{
    issues: Issue[];
    bank: { question: Question; correct: number; why: string }[];
  }>();
  function load() {
    api<NonNullable<typeof data>>("admin/quick").then(set);
  }
  useEffect(load, []);
  return (
    <section className="panel">
      <h2>Quick Check and drive reports</h2>
      {data && !data.issues.length && <p>No open reports.</p>}
      {data?.issues.map((i) => {
        const item = [...data.bank, ...roundBank].find(
          (k) => k.question.id === i.question_id,
        )!;
        return (
          <details key={i.question_id + i.reason}>
            <summary>
              #{i.question_id} · {i.reason} ({i.reports})
            </summary>
            <p>{item.question.prompt}</p>
            <b>{item.question.options[item.correct]}</b>
            <p>{item.why}</p>
            <button
              onClick={async () => {
                await api("admin/quick", "PUT", {
                  id: i.question_id,
                  reason: i.reason,
                });
                load();
              }}
            >
              Mark reviewed
            </button>
          </details>
        );
      })}
    </section>
  );
}
