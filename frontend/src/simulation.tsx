import { useState, useEffect } from "react";
import { paths } from "./rounds";
import { FlagProblem } from "./privacy";
const stages = ["Aptitude", "Coding", "Technical", "HR"];
const minutes = [3, 8, 4, 3];
const questions = paths[1].rounds[0].questions;
const prompts = [
  "",
  "Write Java or Python code returning the first value encountered twice in a list of integers, or null / None if none repeats. For [3,1,1,3] return 1.",
  "Two users try to book the same seat at once. Describe the race and how you would prevent a double booking.",
  "Describe a time you missed a deadline. How did you rebuild trust?",
];
const checks = [
  [],
  [
    "Scan in input order and check membership before inserting into a set.",
    "Return the repeated value immediately. Return null or None after the loop.",
    "Trace [] → none, [0,0] → 0 and [3,1,1,3] → 1. Explain expected O(n) time and O(n) space.",
  ],
  [
    "Show how two reads can see the same available seat.",
    "Enforce one booking per show and seat with a database uniqueness constraint or atomic conditional update.",
    "Explain conflict handling and test simultaneous requests.",
  ],
  [
    "Describe a concrete situation and your responsibility.",
    "Explain when you communicated the risk and what you changed.",
    "Describe an observable result and a prevention step.",
  ],
];
const tips = [
  "Practise percentages and combined work rates.",
  "Trace arrays with duplicates and empty inputs.",
  "Review transactions and uniqueness constraints.",
  "Rehearse a specific example with action and result.",
];
export function Simulation() {
  const [step, move] = useState(-1),
    [end, until] = useState(0),
    [left, tick] = useState(0),
    [review, mark] = useState(false),
    [text, type] = useState(""),
    [answers, pick] = useState<string[]>([]),
    [met, set] = useState<number[]>([]),
    [scores, save] = useState<number[]>([]);
  function begin(i: number) {
    if (!i) save([]);
    move(i);
    mark(false);
    type("");
    pick([]);
    set([]);
    const duration = (minutes[i] || 0) * 60;
    until(Date.now() + duration * 1000);
    tick(duration);
  }
  useEffect(() => {
    if (step < 0 || step >= 4 || review) return;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      tick(seconds);
      if (!seconds) mark(true);
    }, 250);
    return () => clearInterval(timer);
  }, [end, review, step]);
  useEffect(() => {
    document.querySelector("dialog.placement")?.scrollTo(0, 0);
  }, [step, review]);
  if (step < 0)
    return (
      <>
        <p>
          18 minutes of timed work plus review. Complete all four rounds, even
          if you miss a practice target. Closing clears this run.
        </p>
        {stages.map((name, i) => (
          <p key={name}>
            {i + 1} · {name} · {minutes[i]} min
          </p>
        ))}
        <p>
          Aptitude uses an answer key. Grade your other responses using
          checklists. Code stays on your device and is never executed. These
          practice targets are estimates.
        </p>
        <button className="primary" onClick={() => begin(0)}>
          Start simulation
        </button>
      </>
    );
  if (step === 4)
    return (
      <>
        <h3>Round review</h3>
        <p>Practice target · 2 of 3 in each round. Readiness is unchanged.</p>
        {scores.map((s, i) => (
          <section key={i}>
            <b>
              {stages[i]} · {s}/3 {i > 0 ? "· self-rated" : ""}
            </b>
            <progress max={3} value={s} />
            <p>{s < 2 ? tips[i] : "Target met"}</p>
          </section>
        ))}
        <button onClick={() => begin(0)}>Try another run</button>
      </>
    );
  const hits = step
    ? met.length
    : questions.filter((q, i) => answers[i] === q[2]).length;
  return (
    <>
      <small>ROUND {step + 1} OF 4</small>
      <h3>
        {stages[step]} ·{" "}
        {review ? "Review" : Math.floor(left / 60) + "m " + (left % 60) + "s"}
      </h3>
      <progress max={4} value={step + 1} />
      {step === 0 ? (
        questions.map((q, i) => (
          <fieldset key={q[1]}>
            <legend>{q[1]}</legend>
            {[0, 1, 2].map((j) => {
              const v = q[2 + ((i + j + 1) % 3)];
              return (
                <button
                  key={v}
                  disabled={review}
                  aria-pressed={answers[i] === v}
                  onClick={() => {
                    if (Date.now() < end) {
                      const next = answers.slice();
                      next[i] = v;
                      pick(next);
                    }
                  }}
                >
                  {v}
                </button>
              );
            })}
            {review && (
              <>
                <p>
                  {answers[i] === q[2] ? "Correct" : "Review"} · {q[2]}. {q[5]}
                </p>
                <FlagProblem prompt={q[1]} />
              </>
            )}
          </fieldset>
        ))
      ) : (
        <>
          <p>{prompts[step]}</p>
          <textarea
            aria-label="Round response"
            rows={7}
            readOnly={review}
            value={text}
            onChange={(e) => {
              if (Date.now() < end) type(e.target.value);
            }}
          />
          {review && (
            <>
              <p>Tick only what your response demonstrates.</p>
              {checks[step].map((label, i) => (
                <label className="criterion" key={label}>
                  <input
                    type="checkbox"
                    disabled={!text.trim()}
                    checked={met.includes(i)}
                    onChange={(e) =>
                      set(
                        e.target.checked
                          ? [...met, i]
                          : met.filter((x) => x !== i),
                      )
                    }
                  />
                  {label}
                </label>
              ))}
              <FlagProblem prompt={prompts[step]} />
            </>
          )}
        </>
      )}
      {review ? (
        <button
          className="primary"
          onClick={() => {
            save([...scores, hits]);
            begin(step + 1);
          }}
        >
          {hits}/3 · {step === 3 ? "See results" : "Next round"}
        </button>
      ) : (
        <button className="primary" onClick={() => mark(true)}>
          Review round
        </button>
      )}
    </>
  );
}
