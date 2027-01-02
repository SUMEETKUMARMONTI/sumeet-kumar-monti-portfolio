import { useState, useRef } from "react";
import {
  CodeXml,
  Coffee,
  Layers,
  Terminal,
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Check,
  RotateCcw,
  Download,
} from "lucide-react";
import { crash, calendar, day, roles, drills, recommend } from "./plan";
import type { Report } from "./api";
type Session = { id: number; reason: string; date: string; done: boolean };
type Plan = {
  role: number;
  date: string;
  minutes: number;
  sessions: Session[];
};
function retrieve(key: string): Plan | null {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}
function short(date: string) {
  return new Date(date + "T12:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}
export function Planner({
  account,
  role,
  report,
  practice,
  job,
}: {
  account?: string;
  job?: { title: string; body: string; due?: string | null };
  role?: string;
  report?: Report;
  practice?: (skill: string) => void;
}) {
  const key = "prep-trail-" + (account || "guest");
  const [guest] = useState(() =>
    account && !job ? retrieve("prep-trail-guest") : null,
  );
  const [plan, setPlan] = useState(() => retrieve(key));
  const [editing, edit] = useState(!plan),
    [selected, select] = useState(
      plan?.role ?? Math.max(0, roles.indexOf(role || "")),
    ),
    [text, type] = useState(job ? job.title + " " + (job.body || "") : ""),
    [date, dateTo] = useState(
      plan && plan.date >= day()
        ? plan.date
        : job?.due && job.due >= day() && job.due <= day(30)
          ? job.due
          : day(7),
    ),
    [minutes, budget] = useState(plan?.minutes || 30);
  const [index, pick] = useState(
      Math.max(0, plan?.sessions.findIndex((s) => !s.done) ?? 0),
    ),
    [shown, reveal] = useState(false),
    [failed, fail] = useState(false);
  const box = useRef<HTMLElement>(null);
  const gaps =
    report?.skills.filter((s) => s.score < s.required).map((s) => s.skill) ||
    [];
  const order = recommend(selected, text, gaps);
  const matches = order.filter((x) => x.rank >= 2);
  function save(next: Plan | null) {
    setPlan(next);
    try {
      if (next) localStorage.setItem(key, JSON.stringify(next));
      else localStorage.removeItem(key);
      fail(false);
    } catch {
      fail(true);
    }
  }
  function focus(i: number) {
    pick(i);
    reveal(false);
    requestAnimationFrame(() => {
      box.current
        ?.querySelector(".schedule [aria-pressed=true]")
        ?.scrollIntoView({ block: "nearest", inline: "nearest" });
      box.current?.scrollIntoView({ block: "start" });
    });
  }
  function build(preset = 0) {
    const count =
      preset ||
      Math.max(
        1,
        Math.round((Date.parse(date) - Date.parse(day())) / 86400000),
      );
    const sessions = Array.from({ length: count * (minutes / 15) }, (_, i) => {
      const item = preset
        ? crash(
            preset,
            i,
            minutes / 15,
            order.map((o) => o.id),
          )
        : order[i % order.length];
      return {
        date: day(Math.floor((i * 15) / minutes)),
        id: item.id,
        done: false,
        reason:
          !preset && i >= order.length ? "Recall without notes" : item.reason,
      };
    });
    save({
      role: selected,
      date: preset ? day(preset) : date,
      minutes,
      sessions,
    });
    type("");
    edit(false);
    focus(0);
  }
  function finish() {
    if (!plan) return;
    const sessions = plan.sessions.map((s, i) =>
      i === index ? { ...s, done: !s.done } : s,
    );
    save({ ...plan, sessions });
    const next = sessions.findIndex((s) => !s.done);
    focus(next < 0 ? index : next);
  }
  const current = plan?.sessions[index];
  const drill = current && drills[current.id];
  const done = plan?.sessions.filter((s) => s.done).length || 0;
  const open = plan && !editing && current && drill;
  return (
    <section id={job ? account : "planner"} className="planner" ref={box}>
      <div className="planTitle">
        <div>
          <small>
            <CalendarDays /> INTERVIEW PLANNER
          </small>
          <h2>
            {open ? roles[plan.role] + " plan" : "What’s your target role?"}
          </h2>
        </div>
        {open ? (
          <button onClick={() => edit(true)}>Edit plan</button>
        ) : (
          <p>
            {account
              ? "Use your latest skill gaps and a job description."
              : "Try it now. No sign-up needed."}
          </p>
        )}
      </div>
      {failed && (
        <p role="alert">
          Browser storage is unavailable. Download your plan before leaving.
        </p>
      )}
      {!open ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            build();
          }}
        >
          {!plan && guest && (
            <button
              type="button"
              className="link"
              onClick={() => {
                save(guest);
                select(guest.role);
                budget(guest.minutes);
                dateTo(guest.date >= day() ? guest.date : day(7));
                edit(false);
                focus(
                  Math.max(
                    0,
                    guest.sessions.findIndex((x) => !x.done),
                  ),
                );
              }}
            >
              Copy the guest plan from this browser · {roles[guest.role]}
            </button>
          )}
          <div className="roleGrid">
            {roles.map((r, i) => {
              const Icon = [CodeXml, Coffee, Layers, Terminal][i];
              return (
                <button
                  type="button"
                  key={r}
                  aria-pressed={selected === i}
                  onClick={() => select(i)}
                >
                  <Icon />
                  <span>{r}</span>
                  {selected === i ? <Check /> : <ChevronRight />}
                </button>
              );
            })}
          </div>
          <div className="planInputs">
            <div>
              <label>
                Job description <span>· optional</span>
                <textarea
                  rows={4}
                  maxLength={16000}
                  placeholder="Paste a job post to prioritise the skills it mentions…"
                  value={text}
                  onChange={(e) => type(e.target.value)}
                />
              </label>
              <p aria-live="polite">
                {text.trim()
                  ? matches.length
                    ? "Skills detected · " +
                      matches.map((x) => drills[x.id][0]).join(", ")
                    : "No supported keywords found. We’ll use your role."
                  : "Keyword matching runs on this device. The job post isn’t saved."}
              </p>
            </div>
            <div>
              <label>
                Interview date
                <input
                  type="date"
                  required
                  min={day()}
                  max={day(30)}
                  value={date}
                  onChange={(e) => dateTo(e.target.value)}
                />
              </label>
              <label>
                Daily study time
                <select
                  value={minutes}
                  onChange={(e) => budget(+e.target.value)}
                >
                  {[15, 30, 45, 60].map((n) => (
                    <option key={n} value={n}>
                      {n} minutes
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <details className="coach">
            <summary>Interview in 7, 15 or 30 days?</summary>
            <p>
              Use your selected role and time. Short plans focus on priority
              gaps. Longer plans add breadth. Finish with timed recall and
              project rehearsal.
            </p>
            <div className="row">
              {[7, 15, 30].map((n) => (
                <button
                  type="button"
                  key={n}
                  onClick={() => {
                    if (
                      !plan ||
                      confirm("Replace this plan and its progress?")
                    ) {
                      dateTo(day(n));
                      build(n);
                    }
                  }}
                >
                  {n}-day crash plan
                </button>
              ))}
            </div>
          </details>
          <div className="planActions">
            <button className="primary">
              {plan ? "Replace my plan" : "Build my plan"} <ArrowRight />
            </button>
            {plan ? (
              <>
                <button type="button" onClick={() => edit(false)}>
                  Cancel
                </button>
                <p>Replacing clears completed sessions.</p>
              </>
            ) : (
              <p>Plan up to 30 days ahead. Progress stays in this browser.</p>
            )}
          </div>
        </form>
      ) : (
        <>
          <p>
            {short(plan.date)} interview · {plan.minutes} min/day · {done} of{" "}
            {plan.sessions.length} sessions complete
          </p>
          <progress
            value={done}
            max={plan.sessions.length}
            aria-label="Plan completion"
          />
          <div className="agenda">
            <div className="schedule">
              {plan.sessions.map((s, i) => (
                <button
                  key={i}
                  aria-pressed={i === index}
                  onClick={() => focus(i)}
                >
                  <span>{short(s.date)}</span>
                  {drills[s.id][0]}
                  {s.done ? <Check aria-label="Completed" /> : <ChevronRight />}
                </button>
              ))}
            </div>
            <div className="exercise">
              <small>{current.reason} · 15 MIN</small>
              <h3>{drill[0]}</h3>
              <p>{drill[2]}</p>
              {current.reason === "Recall without notes" && (
                <p>
                  Repeat round · Explain your approach out loud in two minutes,
                  then give a different example and one way your solution could
                  fail.
                </p>
              )}
              <label>
                Your answer · private scratchpad
                <textarea
                  key={index}
                  rows={3}
                  placeholder="Try it first. Notes clear when you change sessions."
                />
              </label>
              {shown || current.done ? (
                <>
                  <div className="solution">
                    <b>Check your reasoning</b>
                    <p>{drill[3]}</p>
                  </div>
                  <button className="primary" onClick={finish}>
                    {current.done ? "Reopen session" : "Mark complete"}
                  </button>
                </>
              ) : (
                <button className="primary" onClick={() => reveal(true)}>
                  Reveal walkthrough
                </button>
              )}
              {practice && (
                <button className="link" onClick={() => practice(drill[0])}>
                  Practise {drill[0]} MCQs
                </button>
              )}
            </div>
          </div>
          {done === plan.sessions.length && (
            <p role="status">
              All sessions complete. Test your recall with a fresh assessment.
            </p>
          )}
          <div className="planActions">
            <a
              className="link"
              download="PrepPath-plan.txt"
              href={
                "data:text/plain;charset=utf-8," +
                encodeURIComponent(
                  roles[plan.role] +
                    " · " +
                    plan.date +
                    "\n" +
                    plan.sessions
                      .map((s) =>
                        [
                          s.date,
                          s.done ? "✓" : "○",
                          ...drills[s.id].filter((_, i) => i !== 1),
                        ].join(" · "),
                      )
                      .join("\n\n"),
                )
              }
            >
              <Download /> Download plan
            </a>
            {done < plan.sessions.length && (
              <a
                className="link"
                download="PrepPath.ics"
                href={
                  "data:text/calendar;charset=utf-8," +
                  encodeURIComponent(calendar(plan.role, plan.sessions))
                }
              >
                <CalendarDays /> Export calendar
              </a>
            )}
            <button
              onClick={() => {
                if (confirm("Clear this plan and its completion history?")) {
                  save(null);
                  edit(true);
                  focus(0);
                }
              }}
            >
              <RotateCcw /> Clear plan
            </button>
          </div>
        </>
      )}
    </section>
  );
}
