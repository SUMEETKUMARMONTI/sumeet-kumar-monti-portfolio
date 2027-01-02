import { Award, Flame, Target } from "lucide-react";
import type { History, Report } from "./api";
export function Pulse({
  history,
  report,
  streak,
  today,
  review,
  practice,
}: {
  history: History[];
  report?: Report;
  streak: number;
  today: string;
  review: () => void;
  practice: (skill: string) => void;
}) {
  const completed = history.filter((h) => h.score !== null);
  const week = completed.filter((h) => {
    const days =
      (Date.parse(today) - Date.parse(h.created.slice(0, 10))) / 86400000;
    return days >= 0 && days < 7;
  });
  const xp = completed.reduce((sum, h) => sum + Math.round(h.score! / 5), 0);
  const score = report?.score ?? 0;
  const gaps = report?.skills
    .filter((s) => s.score < s.required)
    .sort((a, b) => b.required - b.score - (a.required - a.score))
    .slice(0, 3);
  return (
    <>
      <div className="pulse">
        <button className="panel" onClick={review}>
          <svg viewBox="0 0 80 80" width="74" height="74" aria-hidden>
            <circle
              cx="40"
              cy="40"
              r="33"
              stroke="var(--soft)"
              strokeWidth="7"
              fill="none"
            />
            <circle
              cx="40"
              cy="40"
              r="33"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="7"
              pathLength="100"
              strokeDasharray={score + " 100"}
              transform="rotate(-90 40 40)"
              strokeLinecap="round"
            />
            <text x="40" y="46" fill="currentColor" textAnchor="middle">
              {report ? Math.round(score) + "%" : "—"}
            </text>
          </svg>
          <span>
            Readiness<strong>{report?.level || "Get a baseline"}</strong>
          </span>
        </button>
        <section className="panel">
          <Flame />
          <div>
            Study streak
            <strong>
              {streak} {streak === 1 ? "day" : "days"}
            </strong>
            {week.length} finished tests started in 7 days
          </div>
        </section>
        <section className="panel">
          <Award />
          <div>
            Level {1 + Math.floor(xp / 100)} · {xp} XP
            <strong>
              {xp >= 100
                ? "Century club"
                : xp
                  ? "First points"
                  : "Earn your first badge"}
            </strong>
            Up to 20 XP per test, based on score
          </div>
        </section>
      </div>
      {gaps && (
        <section className="panel">
          <h2>Skills to focus on</h2>
          {gaps.length ? (
            gaps.map((s) => (
              <button
                className="quick"
                key={s.skill}
                onClick={() => practice(s.skill)}
              >
                <Target />
                {s.skill}
                <span className="grow" />
                {Math.round(s.score)}% / {s.required}%
              </button>
            ))
          ) : (
            <p>All skill targets met. Try another mock to check consistency.</p>
          )}
        </section>
      )}
    </>
  );
}
