import { CompassPanel, Match, type Log } from "./CompassPanel";
import { DebugLab } from "./DebugLab";
import { Bug } from "lucide-react";
import { useState, useEffect } from "react";
import {
  Bookmark,
  Target,
  Mic,
  Library,
  RotateCcw,
  Check,
  ArrowRight,
} from "lucide-react";
import { bank } from "./practice.json";
import "./hub.css";
type Item = {
  question: {
    id: number;
    topic: string;
    prompt: string;
    options: string[];
    reviewed: string;
    level?: string;
    tag?: string;
  };
  correct: number;
  explanation: string;
};
const core: Item[] = Object.values(bank);

const tabs = ["Today", "Topics", "Mistakes", "Saved", "Interview", "Debug lab"];
const icons = [Target, Library, RotateCcw, Bookmark, Mic, Bug];
const prompts = [
  [
    "Project walkthrough",
    "Walk me through one feature you built. What did you own?",
    "Name the user problem",
    "Explain a design decision and an alternative",
    "Show how you tested the feature",
  ],
  [
    "Backend design",
    "Two candidates submit the same form twice. How would you prevent duplicate applications?",
    "Define the uniqueness rule",
    "Explain a database constraint or idempotency key",
    "Describe a concurrent test and expected response",
  ],
  [
    "HR round",
    "Tell me about a time you had to learn a tool quickly.",
    "Give a specific deadline or constraint",
    "Describe how you used documentation",
    "Explain the outcome and what you would change",
  ],
  [
    "SQL debugging",
    "A report suddenly shows duplicate candidates after a join. How would you investigate?",
    "Check the join keys",
    "Identify one-to-many relationships",
    "Verify the intended number of rows per candidate",
  ],
  [
    "Teamwork",
    "A teammate disagrees with your technical approach. What do you do?",
    "Explain both options fairly",
    "Choose a shared measure of success",
    "Describe how you would document the decision",
  ],
];
function Interview() {
  const [i, pick] = useState(0),
    [left, set] = useState(90),
    [run, start] = useState(false),
    [checks, mark] = useState<string[]>([]);
  useEffect(() => {
    if (!run) return;
    const end = Date.now() + left * 1000;
    const id = setInterval(() => {
      const t = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      set(t);
      if (!t) start(false);
    }, 250);
    return () => clearInterval(id);
  }, [run]);
  function reset() {
    start(false);
    set(90);
    mark([]);
  }
  return (
    <>
      <select
        aria-label="Interview topic"
        value={i}
        onChange={(e) => {
          reset();
          pick(+e.target.value);
        }}
      >
        {prompts.map(([title], n) => (
          <option key={title} value={n}>
            {title}
          </option>
        ))}
      </select>
      <h3>{prompts[i][1]}</h3>
      <p>Speak aloud. No recording or microphone access.</p>
      <div className="phRow">
        <strong>
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
        </strong>
        <button className="phGo" disabled={!left} onClick={() => start(!run)}>
          {run
            ? "Pause"
            : left === 90
              ? "Start 90 seconds"
              : left
                ? "Resume"
                : "Time up"}
        </button>
        <button onClick={reset}>Retry</button>
      </div>
      <h4>Self-check · {checks.length}/3</h4>
      {prompts[i].slice(2).map((x) => (
        <label key={x}>
          <input
            type="checkbox"
            checked={checks.includes(x)}
            onChange={() => mark(toggle(checks, x))}
          />
          {x}
        </label>
      ))}
      <p>
        {checks.length === 3
          ? "All points covered. Try a different question."
          : "On your next attempt, focus on the unchecked points."}
      </p>
    </>
  );
}
function toggle<T>(list: T[], x: T) {
  return list.includes(x) ? list.filter((y) => y !== x) : [...list, x];
}
type History = Log;
const key = "prep.hub.1";
function read(): History {
  try {
    const h = JSON.parse(localStorage.getItem(key) || "null");
    if (Array.isArray(h?.wrong) && Array.isArray(h.saved) && h.days) return h;
  } catch {}
  return { saved: [], wrong: [], days: {} };
}
export function PracticeHub() {
  const [demo, setDemo] = useState(false);
  return <Workspace key={String(demo)} sample={demo} demo={setDemo} />;
}
function Workspace({
  sample,
  demo,
}: {
  sample: boolean;
  demo: (v: boolean) => void;
}) {
  const [more, load] = useState<Item[]>([]),
    [query, find] = useState(""),
    [failed, fail] = useState(false);
  const questions = core.concat(more);
  const topics = [...new Set(questions.map((x) => x.question.topic))];

  const [data, save] = useState<History>(() =>
      sample
        ? {
            days: {},
            saved: [2, 6],
            wrong: [1, 3],
            skills: { Java: [3, 4], SQL: [1, 4], Reasoning: [2, 3] },
          }
        : read(),
    ),
    [error, warn] = useState(false),
    [tab, select] = useState(0),
    [topic, filter] = useState(topics[0]),
    [index, move] = useState(0),
    [answer, choose] = useState<number | null>(null);
  const now = new Date(),
    today = Math.floor(
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000,
    );
  const days = Array.from({ length: 7 }, (_, i) => today - 6 + i);
  const done = data.days[today] || [];
  const schedule = data.due || {};
  const due = Object.keys(schedule)
    .map(Number)
    .filter((id) => schedule[id].day <= today);
  const rotating = Array.from(
    { length: core.length },
    (_, i) => core[(today * 5 + i * 7) % core.length],
  );
  const priority = rotating
    .filter((x) => {
      const score = data.skills?.[x.question.topic];
      return score && score[0] / score[1] < 0.6 && !schedule[x.question.id];
    })
    .slice(0, 2);
  const ids =
    data.plan?.day === today
      ? data.plan.ids
      : [
          ...new Set([
            ...due.filter((id) => id < 1000),
            ...data.wrong.filter((id) => id < 1000 && !schedule[id]),
            ...priority.map((x) => x.question.id),
            ...rotating.map((x) => x.question.id),
          ]),
        ].slice(0, 5);
  const daily = ids.map((id) => core.find((x) => x.question.id === id)!);
  useEffect(() => {
    if (more.length || failed || ![1, 2, 3].includes(tab)) return;
    const ctrl = new AbortController();
    fetch("/library.json", { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(load)
      .catch(() => {
        if (!ctrl.signal.aborted) fail(true);
      });
    return () => ctrl.abort();
  }, [tab, failed, more.length]);
  const completed = daily.filter((x) => done.includes(x.question.id)).length;
  const [queue, store] = useState<number[]>([]);
  function open(t: number) {
    select(t);
    find("");
    store(t === 2 ? [...new Set([...due, ...data.wrong])] : data.saved);
    if (matchMedia("(max-width:680px)").matches)
      requestAnimationFrame(() =>
        document.querySelector(".phTabs")?.scrollIntoView({ block: "start" }),
      );
    move(0);
    choose(null);
  }
  function update(next: History) {
    save(next);
    if (sample) return;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      warn(true);
    }
  }
  const list =
    tab === 0
      ? daily.filter(
          (x) =>
            !done.includes(x.question.id) ||
            (answer !== null && x.question.id === index),
        )
      : questions.filter((x) =>
          tab === 1
            ? query
              ? [
                  x.question.topic,
                  x.question.tag,
                  x.question.level,
                  x.question.prompt,
                ]
                  .join(" ")
                  .toLowerCase()
                  .includes(query.toLowerCase())
              : x.question.topic === topic
            : queue.includes(x.question.id),
        );
  const item =
    tab === 0 && answer !== null
      ? list.find((x) => x.question.id === index)
      : list[index];
  const q = item?.question;
  function submit(n: number) {
    if (answer !== null || !q) return;
    choose(n);
    if (!tab) move(q.id);
    const wrong = data.wrong.filter((id) => id !== q.id);
    if (n !== item!.correct) wrong.push(q.id);
    const history = Object.fromEntries(
      Array.from({ length: 28 }, (_, i) => [
        today - i,
        data.days[today - i] || [],
      ]),
    );
    history[today] = [...new Set([...done, q.id])];
    const correct = n === item.correct,
      nextDue = { ...schedule },
      last = schedule[q.id];
    if (!correct) nextDue[q.id] = { day: today + 1, step: 0 };
    else if (last && last.day <= today) {
      if (last.step === 3) delete nextDue[q.id];
      else
        nextDue[q.id] = {
          day: today + [3, 7, 14][last.step],
          step: last.step + 1,
        };
    }
    const [hits, total] = data.skills?.[q.topic] || [0, 0];
    update({
      ...data,
      days: history,
      wrong,
      due: nextDue,
      plan: { day: today, ids },
      skills: {
        ...data.skills,
        [q.topic]: [hits + Number(correct), total + 1],
      },
    });
  }
  return (
    <section className="ph" id="practice" aria-label="Practice studio">
      <div className="phTop">
        <div>
          <small>MY WORKSPACE</small>
          <h2>Practice studio</h2>
        </div>
        <p>
          {sample
            ? "Demo profile · changes discarded on exit"
            : error
              ? "Storage unavailable · session only"
              : "Progress saved on this device"}
        </p>
      </div>
      <CompassPanel
        data={data}
        sample={sample}
        demo={demo}
        count={completed}
        today={today}
        due={due.length}
        open={open}
        search={(s) => {
          open(1);
          find(s);
        }}
      />
      <div className="phTabs">
        {tabs.map((name, t) => {
          const Icon = icons[t];
          return (
            <button key={name} aria-pressed={tab === t} onClick={() => open(t)}>
              <Icon size={18} />
              {name}
              {t === 2 ? " (" + data.wrong.length + ")" : ""}
            </button>
          );
        })}
      </div>
      <div className="phGrid">
        <div className="phCard">
          {tab === 5 ? (
            <DebugLab sample={sample} />
          ) : tab === 4 ? (
            <Interview />
          ) : (
            <>
              {failed && (
                <button onClick={() => fail(false)}>
                  Library unavailable · retry
                </button>
              )}
              {tab === 2 && (
                <p>
                  Review after 1, 3, 7 and 14 days. Early practice is welcome.{" "}
                  {due.length} due today.
                </p>
              )}
              {tab === 1 && query && (
                <button onClick={() => open(1)}>
                  Clear “{query.slice(0, 40)}” · {list.length} results ×
                </button>
              )}
              {tab === 1 && !query && (
                <select
                  aria-label="Practice topic"
                  value={topic}
                  onChange={(e) => {
                    filter(e.target.value);
                    open(1);
                  }}
                >
                  {topics.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              )}
              {[1, 2, 3].includes(tab) && !failed && !more.length ? (
                <p role="status">Loading practice library…</p>
              ) : q && item ? (
                <>
                  <div className="phRow">
                    <small>
                      {q.topic} ·{" "}
                      {tab === 0
                        ? "DAILY FIVE"
                        : index + 1 + " / " + list.length}
                    </small>
                    <button
                      aria-pressed={data.saved.includes(q.id)}
                      onClick={() =>
                        update({ ...data, saved: toggle(data.saved, q.id) })
                      }
                    >
                      <Bookmark size={16} />
                      {data.saved.includes(q.id) ? "Unsave" : "Save"}
                    </button>
                  </div>
                  <h3>{q.prompt}</h3>
                  {q.options.map((x, n) => (
                    <button
                      className="phOption"
                      key={x}
                      disabled={answer !== null}
                      data-state={
                        answer === null
                          ? ""
                          : item.correct === n
                            ? "right"
                            : answer === n
                              ? "wrong"
                              : ""
                      }
                      onClick={() => submit(n)}
                    >
                      <b>{"ABC"[n]}</b>
                      {x}
                      {answer !== null && item.correct === n && (
                        <Check size={18} />
                      )}
                    </button>
                  ))}
                  {answer !== null && (
                    <div role="status" className="phFeedback">
                      <strong>
                        {answer === item.correct
                          ? "Correct"
                          : "Review this · " + q.options[item.correct]}
                      </strong>
                      <p>{item.explanation}</p>
                      <button
                        className="phGo"
                        onClick={() => {
                          choose(null);
                          move(tab === 0 ? 0 : index + 1);
                        }}
                      >
                        {(
                          tab === 0
                            ? completed === 5
                            : index + 1 === list.length
                        )
                          ? "Finish"
                          : "Next question"}
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  )}
                  <div className="phRow">
                    <p>
                      {q.reviewed
                        ? "Reviewed " + q.reviewed
                        : q.level +
                          " · " +
                          q.tag +
                          " · Review date unavailable"}
                    </p>
                    <a
                      href={
                        "mailto:sumeetkrm07@gmail.com?subject=PrepPath%20question%20" +
                        q.id
                      }
                    >
                      Report a problem
                    </a>
                  </div>
                </>
              ) : (
                <>
                  <h3>
                    {!tab
                      ? "Daily five complete"
                      : index
                        ? "Session complete"
                        : tab === 2
                          ? "No mistakes to revisit"
                          : tab === 1
                            ? "No matching questions"
                            : "No saved questions yet"}
                  </h3>
                  <p>
                    {!tab
                      ? "A new selection arrives tomorrow."
                      : tab === 2
                        ? "Scheduled questions return after 1, 3, 7 and 14 days."
                        : "Use Save on any question to build a revision list."}
                  </p>
                  <button
                    className="phGo"
                    onClick={() => open(data.wrong.length ? 2 : 1)}
                  >
                    {data.wrong.length ? "Review mistakes" : "Browse topics"}
                  </button>
                </>
              )}
            </>
          )}
        </div>
        <div>
          <div className="phStats">
            <small>DAILY PROGRESS</small>
            <div
              className="phRing"
              style={{
                background:
                  "conic-gradient(#83e4cc " + completed * 20 + "%,#344978 0)",
              }}
            >
              <b>{completed}/5</b>
            </div>
            <strong>Questions attempted</strong>
            <p>Last 7 days · unique questions per day</p>
            <div className="phChart">
              {days.map((d) => {
                const n = data.days[d]?.length || 0;
                return (
                  <div key={d}>
                    {n}
                    <i
                      style={{
                        height:
                          4 +
                          (n * 52) /
                            Math.max(
                              5,
                              ...days.map((day) => data.days[day]?.length || 0),
                            ),
                      }}
                    />
                    {new Date(d * 86400000).toLocaleDateString("en", {
                      weekday: "short",
                      timeZone: "UTC",
                    })}
                  </div>
                );
              })}
            </div>
          </div>
          <Match />
        </div>
      </div>
    </section>
  );
}
