import { RoundProblem } from "./quick";
import { useEffect, useRef, useState } from "react";
import { paths } from "./rounds";
const [sde, mass, it] = paths.map((p) => p.rounds);
export const mocks = [
  {
    name: "Mass hiring",
    sections: [mass[0], mass[1], mass[2], mass[3]],
    cuts: [2, 2, 2, 1],
  },
  {
    name: "Service-based",
    sections: [mass[0], sde[1], it[2], mass[3]],
    cuts: [2, 2, 2, 2],
  },
  { name: "Startup", sections: [sde[0], sde[2], sde[3]], cuts: [2, 2, 2] },
];
export function sectionScore(correct: number, cut: number) {
  return correct >= cut ? "Met" : "Below";
}
export function Mock() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [type, choose] = useState(0),
    [section, move] = useState(-1),
    [answers, answer] = useState<Record<number, string>>({}),
    [deadline, until] = useState(0),
    [left, time] = useState(180),
    [seed, setSeed] = useState(0);
  const mock = mocks[type],
    part = mock.sections[section];
  function advance(n: number) {
    move(n);
    until(Date.now() + 180000);
    time(180);
    dialog.current?.scrollTo(0, 0);
  }
  useEffect(() => {
    if (!part) return;
    const id = setInterval(() => {
      const delta = deadline - Date.now();
      time(Math.max(0, Math.ceil(delta / 1000)));
      if (delta <= 0) {
        const skip = 1 + Math.floor(-delta / 180000);
        move(section + skip);
        until(deadline + skip * 180000);
        dialog.current?.scrollTo(0, 0);
      }
    }, 250);
    return () => clearInterval(id);
  }, [section, deadline, part]);
  return (
    <div className="coach">
      <button
        className="link"
        onClick={() => {
          move(-1);
          dialog.current?.showModal();
        }}
      >
        Simulate a company drive →
      </button>
      <dialog
        className="roundModal"
        ref={dialog}
        aria-label="Company drive"
        onCancel={(e) => {
          if (part && !confirm("Leave this drive and lose answers?"))
            e.preventDefault();
        }}
      >
        <div className="between">
          <h2>Company drive</h2>
          <button
            onClick={() => {
              if (!part || confirm("Leave this drive and lose answers?"))
                dialog.current?.close();
            }}
          >
            Close drive
          </button>
        </div>
        <p>
          Estimated practice format · No official employer cut-offs. Three
          minutes per section. Skips earn zero.
        </p>
        {section < 0 ? (
          <>
            <label>
              Hiring format
              <select value={type} onChange={(e) => choose(+e.target.value)}>
                {mocks.map((m, i) => (
                  <option key={m.name} value={i}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
            {mock.sections.map((s, i) => (
              <p key={s.title}>
                {i + 1}. {s.title} · Target {mock.cuts[i]}/3
              </p>
            ))}
            <button
              className="primary"
              onClick={() => {
                answer({});
                setSeed(Math.floor(Math.random() * 999));
                advance(0);
              }}
            >
              Begin {mock.sections.length * 3}-minute drive
            </button>
          </>
        ) : part ? (
          <>
            <div className="clockBar">
              {section + 1} / {mock.sections.length} · {part.title} ·{" "}
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </div>
            {part.questions.map((q, i) => (
              <fieldset key={q[1]}>
                <legend>
                  {i + 1}. {q[1]}
                </legend>
                {[0, 1, 2].map((j) => {
                  const o = q[2 + ((seed + i * 2 + j + section) % 3)];
                  return (
                    <button
                      key={o}
                      aria-pressed={answers[section * 3 + i] === o}
                      className="roundOption"
                      onClick={() => {
                        if (Date.now() < deadline)
                          answer({ ...answers, [section * 3 + i]: o });
                      }}
                    >
                      {o}
                    </button>
                  );
                })}
              </fieldset>
            ))}
            <button className="primary" onClick={() => advance(section + 1)}>
              Submit section
            </button>
          </>
        ) : (
          <>
            <h3>{mock.name} results</h3>
            {mock.sections.map((s, i) => {
              const hits = s.questions.filter(
                (q, j) => answers[i * 3 + j] === q[2],
              ).length;
              return (
                <details key={s.title}>
                  <summary>
                    {s.title} · {hits}/3 · {sectionScore(hits, mock.cuts[i])}{" "}
                    target ({mock.cuts[i]}/3)
                  </summary>
                  <progress max={3} value={hits} />
                  {s.questions.map((q, j) => (
                    <div key={q[1]}>
                      <b>
                        {q[0]} ·{" "}
                        {answers[i * 3 + j] === q[2] ? "Correct" : "Review"}
                      </b>
                      <p>{q[1]}</p>
                      <p>
                        You chose {answers[i * 3 + j] || "Skip"}. Answer ·{" "}
                        {q[2]}. {q[5]}
                      </p>
                      <RoundProblem prompt={q[1]} />
                    </div>
                  ))}
                </details>
              );
            })}
          </>
        )}
      </dialog>
    </div>
  );
}
