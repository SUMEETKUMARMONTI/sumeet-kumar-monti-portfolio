import { RoundProblem } from "./quick";
import { Mock } from "./mock";
import { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  Check,
  ChevronRight,
  CodeXml,
  UsersRound,
  Headset,
  Timer,
  X,
  RotateCcw,
  ChartNoAxesCombined,
  CircleCheck,
  CircleX,
} from "lucide-react";
import { paths, type Question } from "./rounds";
type Run = {
  track: number;
  round: number;
  hits: number;
  seconds: number;
  wrong: number[];
};
type Quiz = {
  started: number;
  questions: { question: Question; index: number; options: string[] }[];
  retry: boolean;
};
function shuffle(list: string[]) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
function read(key: string): Run[] {
  try {
    const rows = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}
export function Drives({
  account = "guest",
  initial = 0,
}: {
  account?: string;
  initial?: number;
}) {
  const key = "round-history-v1-" + account;
  const [runs, store] = useState(() => read(key));
  const [track, choose] = useState(runs[0]?.track ?? initial);
  const [round, pick] = useState(0);
  const [quiz, setQuiz] = useState<Quiz>();
  const [index, jump] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [result, finish] = useState<Run>();
  const [left, time] = useState(180);
  const [warning, warn] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const locked = useRef(false);
  const path = paths[track],
    stage = path.rounds[round];
  const recent = path.rounds.map((_, i) =>
    runs.find((r) => r.track === track && r.round === i),
  );
  const attempts = runs.filter((r) => r.track === track && r.round === round);
  const missed = attempts[0]?.wrong;
  const current = quiz?.questions[index];
  function begin(subset?: number[]) {
    const questions = stage.questions
      .map((question, index) => ({
        question,
        index,
        options: shuffle(question.slice(2, 5)),
      }))
      .filter((x) => !subset || subset.includes(x.index));
    locked.current = false;
    setAnswers({});
    jump(0);
    finish(undefined);
    time(questions.length * 60);
    setQuiz({ started: Date.now(), questions, retry: !!subset });
    if (!modal.current?.open) modal.current?.showModal();
    modal.current?.scrollTo(0, 0);
  }
  function submit() {
    if (!quiz || locked.current) return;
    locked.current = true;
    const wrong = quiz.questions
      .filter(({ question, index }) => answers[index] !== question[2])
      .map((x) => x.index);
    const record = {
      track,
      round,
      hits: quiz.questions.length - wrong.length,
      wrong,
      seconds: Math.min(
        quiz.questions.length * 60,
        Math.floor((Date.now() - quiz.started) / 1000),
      ),
    };
    finish(record);
    if (!quiz.retry) {
      const next = [record, ...runs].slice(0, 120);
      store(next);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        warn(true);
      }
    }
    modal.current?.scrollTo(0, 0);
  }
  useEffect(() => {
    if (!quiz || result) return;
    function tick() {
      if (!quiz) return;
      const remaining = Math.max(
        0,
        quiz.questions.length * 60 -
          Math.floor((Date.now() - quiz.started) / 1000),
      );
      time(remaining);
      if (!remaining) submit();
    }
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [quiz, result, answers]);
  function close() {
    if (
      !result &&
      !confirm("Leave this round? Unsubmitted answers will be lost.")
    )
      return;
    modal.current?.close();
    setQuiz(undefined);
  }
  return (
    <section className="drives" id="tracks">
      <Mock />
      <div className="driveTitle">
        <h2>Choose your hiring track</h2>
        <span>4 rounds per track · 3 min each</span>
      </div>
      <div className="trackGrid">
        {paths.map((t, i) => {
          const Icon = [CodeXml, UsersRound, Headset][i];
          return (
            <button
              key={t.name}
              aria-pressed={track === i}
              onClick={() => {
                choose(i);
                pick(0);
              }}
            >
              <span className="trackIcon">
                <Icon />
              </span>
              <span>
                <b>{t.name}</b>
                <span>{t.label}</span>
              </span>
              {track === i ? <CircleCheck /> : <ChevronRight />}
            </button>
          );
        })}
      </div>
      <div className="board">
        <div className="driveTitle">
          <h3>{path.name} practice path</h3>
          <span>{recent.filter(Boolean).length} / 4 rounds tried</span>
        </div>
        <div className="steps">
          {path.rounds.map((r, i) => (
            <button
              key={r.title}
              aria-pressed={i === round}
              onClick={() => pick(i)}
            >
              <span className="stepDot">
                {recent[i]?.hits === 3 ? <Check /> : i + 1}
              </span>
              <b>{r.title}</b>
              <span className="meter">
                {[1, 2, 3].map((n) => (
                  <i
                    key={n}
                    className={n <= (recent[i]?.hits ?? 0) ? "filled" : ""}
                  />
                ))}
              </span>
              <span>
                {recent[i] ? recent[i]!.hits + " / 3 correct" : "Not attempted"}
              </span>
            </button>
          ))}
        </div>
        <div className="brief">
          <div>
            <b>{stage.title}</b>
            <p>{stage.goal}</p>
          </div>
          <button className="primary" onClick={() => begin()}>
            {attempts.length ? "Retake round" : "Start round"} <ArrowRight />
          </button>
        </div>
        {!!attempts.length && (
          <div className="trendRow">
            <ChartNoAxesCombined />
            <b>Latest scores</b>
            <div className="miniTrend">
              {attempts
                .slice(0, 6)
                .reverse()
                .map((a, i) => (
                  <span key={i}>
                    <i style={{ height: 3 + a.hits * 8 }} />
                    {a.hits}/3
                  </span>
                ))}
            </div>
            {!!missed?.length && (
              <button onClick={() => begin(missed)}>
                <RotateCcw /> Retry missed ({missed.length})
              </button>
            )}
          </div>
        )}
        <p className="fineprint">
          {warning
            ? "Storage unavailable. Results last until you leave."
            : "Practice results stay on this device and don’t affect readiness."}{" "}
          Hiring stages vary by employer.
        </p>
      </div>
      <dialog
        className="roundModal"
        ref={modal}
        aria-label="Timed practice"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {quiz && current && (
          <>
            <div className="roundHead">
              <b>{stage.title}</b>
              {!result && (
                <span>
                  <Timer />
                  {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
                </span>
              )}
              <button aria-label="Close round" onClick={close}>
                <X />
              </button>
            </div>
            {!result ? (
              <>
                <small>
                  {current.question[0]} · {index + 1} of {quiz.questions.length}
                </small>
                <h2>{current.question[1]}</h2>
                {current.options.map((o, i) => (
                  <button
                    key={o}
                    className="roundOption"
                    aria-pressed={answers[current.index] === o}
                    onClick={() =>
                      setAnswers({ ...answers, [current.index]: o })
                    }
                  >
                    <b>{"ABC"[i]}</b>
                    {o}
                  </button>
                ))}
                <div className="roundFoot">
                  <button disabled={!index} onClick={() => jump(index - 1)}>
                    Back
                  </button>
                  {index < quiz.questions.length - 1 ? (
                    <button className="primary" onClick={() => jump(index + 1)}>
                      Next question
                    </button>
                  ) : (
                    <button className="primary" onClick={submit}>
                      Finish round
                    </button>
                  )}
                </div>
                <p className="fineprint">
                  Unanswered questions count as missed. The round submits when
                  time runs out.
                </p>
              </>
            ) : (
              <>
                <div className="roundResult">
                  <div
                    className="scoreDonut"
                    style={{
                      background:
                        "conic-gradient(var(--primary) " +
                        (result.hits / quiz.questions.length) * 100 +
                        "%, var(--border) 0)",
                    }}
                  >
                    <b>
                      {result.hits}/{quiz.questions.length}
                    </b>
                  </div>
                  <div>
                    <small>
                      {quiz.retry ? "RETRY" : "ROUND RESULT"} · {result.seconds}
                      s
                    </small>
                    <h2>
                      {result.wrong.length
                        ? "Review your gaps"
                        : "Round cleared"}
                    </h2>
                    {!quiz.retry && attempts[1] && (
                      <p>Previous attempt · {attempts[1].hits}/3</p>
                    )}
                  </div>
                </div>
                {quiz.questions.map(({ question, index }) => {
                  const wrong = result.wrong.includes(index);
                  return (
                    <details key={index} open={wrong}>
                      <summary>
                        {wrong ? <CircleX /> : <CircleCheck />}
                        {question[0]} · {wrong ? "Review" : "Correct"}
                      </summary>
                      <p>{question[1]}</p>
                      <RoundProblem prompt={question[1]} />
                      <p>Your answer · {answers[index] || "Skipped"}</p>
                      <b>{question[2]}</b>
                      <p>{question[5]}</p>
                    </details>
                  );
                })}
                <div className="roundFoot">
                  <button onClick={close}>Return to path</button>
                  {result.wrong.length ? (
                    <button
                      className="primary"
                      onClick={() => begin(result.wrong)}
                    >
                      Retry missed
                    </button>
                  ) : (
                    <button
                      className="primary"
                      onClick={() => {
                        close();
                        pick((round + 1) % 4);
                      }}
                    >
                      View next round
                    </button>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </dialog>
    </section>
  );
}
