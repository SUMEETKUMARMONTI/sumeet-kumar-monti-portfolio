import { Focus } from "./focus";
import { spaced } from "./recall";
import { useEffect, useState } from "react";
import { api, type Entry, type Report, type Target } from "./api";
import { nextInterview, daysUntil, daily, type Block } from "./daily";
import { day } from "./plan";
export function Today({
  account,
  target,
  items,
  report,
  complete,
  sync,
}: {
  account: number;
  target: Target;
  items: Entry[];
  report?: Report;
  sync: () => Promise<void>;
  complete: (e: Entry) => Promise<void>;
}) {
  const [date, setDate] = useState(day());
  const base = "today-" + account + "-" + target.id;
  const [minutes, set] = useState(Number(localStorage.getItem(base)) || 30);
  const [done, save] = useState<Block[]>(() =>
    JSON.parse(localStorage.getItem(base + date) || "[]"),
  );
  const [quick, load] = useState<string[]>([]);
  const [focus, open] = useState<Block>();
  const [error, warn] = useState("");
  const [notice, notify] = useState("");
  const [busy, lock] = useState(false);
  useEffect(() => {
    api<{
      submission?: { role: string };
      result?: { gaps: { topic: string }[] };
    }>("quick/saved").then((r) => {
      if (r.submission?.role === target.role)
        load(r.result?.gaps.map((g) => g.topic) || []);
    });
    const timer = setInterval(() => {
      if (day() !== date) {
        setDate(day());
        save([]);
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [date]);
  const yesterday: Block[] = JSON.parse(
    localStorage.getItem(base + day(-1)) || "[]",
  );
  const tasks = daily(
    date,
    minutes,
    target.role,
    items,
    report,
    quick,
    done,
    yesterday.map((b) => b.id),
  );
  const interview = nextInterview(items, date);
  const days = interview?.due ? daysUntil(date, interview.due) : 0;
  const used = done.reduce((n, t) => n + t.minutes, 0);
  async function finish(t: Block, remembered = true) {
    lock(true);
    warn("");
    notify("");
    try {
      if (t.entry?.kind === "Revision") {
        const { id, ...data } = t.entry;
        const nextReview = spaced(data.stage, remembered);
        await api("entries/" + id, "PUT", {
          ...data,
          due: day(nextReview.days),
          stage: nextReview.stage,
        });
        await sync();
      } else if (t.entry) await complete(t.entry);
      else if (!remembered) {
        const existing = items.find(
          (x) => x.kind === "Revision" && !x.done && x.title === t.prompt,
        );
        const card = {
          kind: "Revision",
          title: t.prompt,
          body: t.answer,
          stage: t.title,
          due: day(1),
          done: false,
        };
        if (existing) await api("entries/" + existing.id, "PUT", card);
        else await api("entries", "POST", card);
        await sync();
      }
      open(undefined);
      if (!remembered) notify("Saved in Mistake notebook for tomorrow.");
      else if (!t.entry) notify(t.title + " practice complete.");

      const next = [
        ...done,
        {
          ...t,
          prompt: "",
          answer: "",
          entry: undefined,
          title: t.entry ? t.entry.kind : t.title,
          why: "",
        },
      ];
      save(next);
      localStorage.setItem(base + date, JSON.stringify(next));
    } catch {
      warn(
        "Could not confirm progress. Check your connection and reload before trying again.",
      );
    } finally {
      lock(false);
    }
  }
  return (
    <section className="panel todayPlan">
      <div className="between">
        <h2>Today’s plan</h2>
        <select
          aria-label="Available today"
          value={minutes}
          onChange={(e) => {
            set(+e.target.value);
            localStorage.setItem(base, e.target.value);
          }}
        >
          {[5, 10, 15, 20, 30, 45, 60].map((n) => (
            <option key={n} value={n}>
              {n} min
            </option>
          ))}
        </select>
      </div>
      {interview && (
        <div className="practiceNotice">
          <b>
            {interview.title} ·{" "}
            {days === 0
              ? "Today"
              : days === 1
                ? "Tomorrow"
                : days + " days left"}
          </b>
          <br />
          {days <= 1
            ? "Rehearse your project and HR answers first."
            : days <= 3
              ? "Prioritise job skills and a project walkthrough."
              : "Work on job requirements and assessment gaps."}
        </div>
      )}
      <progress
        aria-label="Planned minutes completed"
        value={Math.min(used, minutes)}
        max={minutes}
      />
      <p>
        {used} planned minutes completed · {tasks.length} blocks left
      </p>
      {notice && (
        <p className="practiceNotice" role="status">
          {notice}
        </p>
      )}
      {error && !focus && <p role="alert">{error}</p>}
      {focus && (
        <Focus
          task={focus}
          busy={busy}
          error={error}
          close={() => open(undefined)}
          finish={(ok) => finish(focus, ok)}
        />
      )}
      {tasks.map((t, i) => (
        <details key={t.id} open={i === 0}>
          <summary>
            {t.minutes} min · {t.title}
          </summary>
          <small>{t.why}</small>
          <p>{t.prompt}</p>
          {!t.entry ? (
            <button
              className="primary"
              disabled={busy}
              onClick={() => {
                warn("");
                open(t);
              }}
            >
              Start {t.minutes}-minute practice
            </button>
          ) : (
            <>
              {t.answer && (
                <details>
                  <summary>
                    {t.entry && t.entry.kind !== "Revision"
                      ? "Task notes"
                      : "Check your answer"}
                  </summary>
                  <p>{t.answer}</p>
                </details>
              )}
              <button
                className="primary"
                disabled={busy}
                onClick={() => finish(t)}
              >
                {t.entry?.kind === "Revision" ? "Remembered" : "Finish block"}
              </button>
              {t.entry?.kind === "Revision" && (
                <button disabled={busy} onClick={() => finish(t, false)}>
                  Missed · retry tomorrow
                </button>
              )}
            </>
          )}
        </details>
      ))}
      {!tasks.length && (
        <p>Today’s time is covered. Come back tomorrow for the next plan.</p>
      )}
    </section>
  );
}
