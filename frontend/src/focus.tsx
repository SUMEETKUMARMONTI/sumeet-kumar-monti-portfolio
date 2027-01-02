import { useEffect, useRef, useState } from "react";
import { Pause, Play, X } from "lucide-react";
import type { Block } from "./daily";

export function Focus({
  task,
  busy,
  error,
  close,
  finish,
}: {
  task: Block;
  busy: boolean;
  error: string;
  close: () => void;
  finish: (remembered: boolean) => void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const [left, time] = useState(task.minutes * 60);
  const [until, start] = useState(() => Date.now() + left * 1000);
  const [shown, reveal] = useState(false);
  useEffect(() => {
    const el = modal.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (!until) return;
    const id = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      time(seconds);
      if (!seconds) start(0);
    }, 250);
    return () => clearInterval(id);
  }, [until]);
  return (
    <dialog
      aria-label="Focus practice"
      className="studyFocus"
      ref={modal}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="between">
        <small>FOCUS PRACTICE</small>
        <button disabled={busy} aria-label="Leave practice" onClick={close}>
          <X size={18} />
        </button>
      </div>
      <h2>{task.title}</h2>
      <div className="focusClock">
        <strong role="timer">
          {String(Math.floor(left / 60)).padStart(2, "0")}:
          {String(left % 60).padStart(2, "0")}
        </strong>
        {left > 0 ? (
          <button onClick={() => start(until ? 0 : Date.now() + left * 1000)}>
            {until ? <Pause size={16} /> : <Play size={16} />}
            {until ? "Pause" : "Resume"}
          </button>
        ) : (
          <span>Finish at your pace</span>
        )}
      </div>
      <p>{task.prompt}</p>
      <label>
        Your attempt (optional)
        <textarea
          rows={4}
          placeholder="Write your approach, code or an example…"
        />
      </label>
      <small>Private scratchpad · clears when you leave</small>
      {shown ? (
        <>
          <section>
            <b>Compare your answer</b>
            <p>{task.answer}</p>
          </section>
          <p>Could you explain this without looking?</p>
          <div className="row">
            <button
              disabled={busy}
              className="primary"
              onClick={() => finish(true)}
            >
              I got it
            </button>
            <button disabled={busy} onClick={() => finish(false)}>
              Retry tomorrow
            </button>
          </div>
        </>
      ) : (
        <button className="primary compare" onClick={() => reveal(true)}>
          Show solution
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </dialog>
  );
}
