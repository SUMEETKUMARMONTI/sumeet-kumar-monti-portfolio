import { standalone } from "./edition";
import { nextInterview, daysUntil } from "./daily";
import { day } from "./plan";
import type { Entry } from "./api";
import { useState, useEffect, useRef } from "react";
import {
  ListChecks,
  ClipboardCheck,
  Mic,
  MessageCircle,
  Users,
  Wallet,
  ChartNoAxesColumn,
  X,
  CalendarDays,
} from "lucide-react";
import { api, type History, type Attempt, type Report } from "./api";
import { Eligibility, Offers } from "./decisions";
import { Voice } from "./voice";
import { Simulation } from "./simulation";
import { Peer } from "./peer";
const tools = [
  "Full simulation",
  "Eligibility",
  "Project viva",
  "Communication",
  "Peer interview",
  "Compare offers",
  "Weakness map",
  "Countdown",
];
const icons = [
  ListChecks,
  ClipboardCheck,
  Mic,
  MessageCircle,
  Users,
  Wallet,
  ChartNoAxesColumn,
  CalendarDays,
];
export function Heatmap({ reports }: { reports: History[] }) {
  const [data, set] = useState<Report[]>([]),
    [error, fail] = useState(false);
  const ids = reports
    .slice(0, 5)
    .reverse()
    .map((r) => r.id)
    .join(",");
  useEffect(() => {
    if (!ids) return;
    let live = true;
    Promise.all(ids.split(",").map((id) => api<Attempt>("attempts/" + id)))
      .then((rows) => {
        if (live) set(rows.flatMap((a) => (a.report ? [a.report] : [])));
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [ids]);
  if (!ids)
    return (
      <p>
        Complete a full assessment for your current target. After a retest
        you’ll see repeated gaps here.
      </p>
    );
  if (error)
    return (
      <p role="alert">Couldn’t load past scores. Reopen this tool to retry.</p>
    );
  if (!data.length) return <p>Loading scores…</p>;
  const rows = [...new Set(data.flatMap((r) => r.skills.map((s) => s.skill)))]
    .map((name) => {
      const cells = data.map((r) => r.skills.find((s) => s.skill === name));
      return {
        name,
        cells,
        misses: cells.filter((s) => s && s.score < s.required).length,
      };
    })
    .sort((a, b) => b.misses - a.misses);
  return (
    <>
      <p>
        Last {data.length} assessments, oldest first. Each cell shows score /
        target in percent. ↓ means below target. A dash means untested.
      </p>
      {rows.map((row) => (
        <section key={row.name}>
          <b>
            {row.name} · {row.misses} below target
          </b>
          <div className="scoreCells">
            {row.cells.map((s, i) => (
              <span
                key={i}
                className={!s ? "" : s.score < s.required ? "low" : "met"}
              >
                {s
                  ? (s.score < s.required ? "↓" : "✓") +
                    Math.round(s.score) +
                    "/" +
                    s.required
                  : "—"}
              </span>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
export function Placement({
  account,
  items,
  reports,
  go,
}: {
  account: number;
  items: Entry[];
  reports: History[];
  go: (page: number) => void;
}) {
  const interview = nextInterview(items, day());
  const days = interview?.due ? daysUntil(day(), interview.due) : 0;
  const [tab, select] = useState(-1);
  const ref = useRef<HTMLDialogElement>(null);
  function close() {
    ref.current?.close();
    select(-1);
  }
  return (
    <section id="toolkit" className="panel toolkit">
      <h2>Placement toolkit</h2>
      <div className="kitGrid">
        {tools.map((name, i) => {
          if (standalone && [4, 6, 7].includes(i)) return null;
          const Icon = icons[i];
          return (
            <button
              key={name}
              onClick={() => {
                select(i);
                ref.current?.showModal();
                ref.current?.scrollTo(0, 0);
              }}
            >
              <Icon size={21} />
              {name}
            </button>
          );
        })}
      </div>
      <dialog
        ref={ref}
        className="studyFocus placement"
        aria-label={tools[tab]}
        onCancel={() => select(-1)}
      >
        <div className="between">
          <h2>{tools[tab]}</h2>
          <button aria-label="Close tool" onClick={close}>
            <X size={18} />
          </button>
        </div>
        {tab === 0 && <Simulation />}
        {tab === 1 && <Eligibility />}
        {tab === 2 && <Voice />}
        {tab === 3 && <Voice mode="speaking" />}
        {tab === 4 && <Peer account={account} />}
        {tab === 5 && <Offers />}
        {tab === 6 && (
          <>
            <Heatmap reports={reports} />
            <button
              className="primary"
              onClick={() => {
                close();
                go(4);
              }}
            >
              Practise a skill
            </button>
          </>
        )}
        {tab === 7 && (
          <>
            {interview && (
              <section>
                <small>NEXT INTERVIEW · {interview.due}</small>
                <h3>{interview.title}</h3>
                <strong>
                  {days === 0
                    ? "Today"
                    : days === 1
                      ? "Tomorrow"
                      : days + " days to go"}
                </strong>
                <p>
                  {days <= 1
                    ? "Practise one project decision and a concise introduction."
                    : days <= 3
                      ? "Review job-specific skills and rehearse your project."
                      : "Run a timed simulation and target the weakest round."}
                </p>
                <button
                  className="primary"
                  onClick={() => select(days <= 1 ? 3 : days <= 3 ? 2 : 0)}
                >
                  Start recommended practice
                </button>
              </section>
            )}
            <p>
              Add or edit an application, set the stage to Interview and enter
              the date. Include job skills in Notes. The nearest upcoming
              interview appears in Today’s plan.
            </p>
            <p>
              Within three days the plan prioritises matching skills and project
              rehearsal. On the final day it starts with your project and HR
              practice.
            </p>
            <button
              className="primary"
              onClick={() => {
                close();
                go(9);
              }}
            >
              Open applications
            </button>
          </>
        )}
      </dialog>
    </section>
  );
}
