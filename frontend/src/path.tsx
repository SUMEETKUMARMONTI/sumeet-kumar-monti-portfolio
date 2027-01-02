import type { Skill, Report } from "./api";
import { CircleCheck, Lock, Target } from "lucide-react";
export function Path({
  skills,
  report,
  start,
}: {
  skills: Skill[];
  report?: Report;
  start: (s: string) => void;
}) {
  const complete = new Set(
    report?.skills.filter((s) => s.score >= s.required).map((s) => s.skill),
  );
  return (
    <section className="panel">
      <h2>Skill path</h2>
      <p>
        Reach each target to complete a skill. Prerequisites guide the order.
        All topics stay available in Practice.
      </p>
      <ol className="path">
        {skills.map((s) => {
          const waiting =
            s.prerequisites
              ?.split(/[,;|]/)
              .map((p) => p.trim())
              .filter(
                (p) => skills.some((x) => x.skill === p) && !complete.has(p),
              ) || [];
          const done = complete.has(s.skill);
          const Icon = done ? CircleCheck : waiting.length ? Lock : Target;
          return (
            <li key={s.skill}>
              <Icon />
              <div>
                <b>{s.skill}</b>
                <p>
                  {done
                    ? "Completed"
                    : waiting.length
                      ? "Locked · first study " + waiting.join(", ")
                      : "Current"}{" "}
                  · {s.required}% target
                </p>
              </div>
              {!done && !waiting.length && (
                <button onClick={() => start(s.skill)}>Practise</button>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
