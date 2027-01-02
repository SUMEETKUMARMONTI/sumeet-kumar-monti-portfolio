import { useState, useEffect, useRef } from "react";
export function critique(answer: string, topic: string) {
  const words = answer.trim().split(/\s+/).filter(Boolean);
  const tips = [];
  if (!answer.toLowerCase().includes(topic.toLowerCase()))
    tips.push("Connect the answer to " + topic + " and the problem it solved.");
  if (
    !/\bI (built|implemented|designed|tested|changed|debugged|chose|fixed|wrote|created)/i.test(
      answer,
    )
  )
    tips.push("Explain which part you personally implemented.");
  if (!/because|instead|trade.off|alternative|compared|chose/i.test(answer))
    tips.push("Name an alternative and explain why you chose this approach.");
  if (!/\d|verified|measured|demonstrated|reproduced/i.test(answer))
    tips.push(
      "Describe a test or a measurable result. Use only evidence you have.",
    );
  if (words.length > 180)
    tips.push("Trim the background and lead with the decision.");
  return { words: words.length, tips };
}
export function communication(answer: string) {
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const tips: string[] = [];
  if (words < 35) tips.push("Add an example and connect it to the role.");
  if (words > 140) tips.push("Trim the background for a one-minute response.");
  if (
    !/built|fixed|implemented|helped|tested|designed|resolved|improved/i.test(
      answer,
    )
  )
    tips.push("Use a concrete action to explain your contribution.");
  if (!/result|verified|reduced|increased|learned|\d/i.test(answer))
    tips.push("End with a result or a lesson.");
  return { words, tips };
}
export function Voice({ mode = "project" }: { mode?: string }) {
  const speaking = mode === "speaking";
  const [project, write] = useState(""),
    [answer, type] = useState(""),
    [clip, setClip] = useState(""),
    [recording, set] = useState(false),
    [error, warn] = useState(""),
    [feedback, show] = useState<ReturnType<typeof critique>>(),
    [prior, save] = useState<number>(),
    [round, next] = useState(0);
  const alive = useRef(true);
  const [pending, wait] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const topic =
    project.trim().split(/[.\n]/).filter(Boolean)[0]?.slice(0, 80) ||
    "your project";
  const questions = speaking
    ? [
        "Introduce yourself in 60 seconds. Connect one project to your target role.",
        "Explain a technical setback to a non-technical manager.",
        "Tell HR how you resolved a disagreement with a teammate.",
      ]
    : [
        "What part of " +
          topic +
          " did you personally build, and who needed it?",
        "Which alternative did you reject for " + topic + " and why?",
        "How did you verify that " +
          topic +
          " worked under realistic conditions?",
        "Trace one request through " + topic + ". Where could it fail?",
        "If usage of " +
          topic +
          " grew tenfold, what would you measure before changing the design?",
        "Which part of " +
          topic +
          " would you redesign today? Explain the trade-off.",
      ];
  useEffect(
    () => () => {
      if (clip) URL.revokeObjectURL(clip);
    },
    [clip],
  );
  useEffect(
    () => () => {
      alive.current = false;
      const r = recorder.current;
      if (r) {
        r.onstop = null;
        r.stream.getTracks().forEach((t) => t.stop());
      }
      window.speechSynthesis?.cancel();
    },
    [],
  );
  async function record() {
    if (recording) {
      recorder.current?.stop();
      return;
    }
    warn("");
    let stream: MediaStream | undefined;
    try {
      wait(true);
      alive.current = true;
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const r = new MediaRecorder(stream);
      recorder.current = r;
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        r.stream.getTracks().forEach((t) => t.stop());
        setClip(URL.createObjectURL(new Blob(chunks, { type: r.mimeType })));
        set(false);
      };
      r.start();
      set(true);
      setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 90000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      warn("Microphone unavailable. Type your response below.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="panel coach">
      {speaking ? (
        <p>
          Practise a one-minute answer. Listen back for pace, pauses and
          clarity. Recording stays in this tab.
        </p>
      ) : (
        <>
          {" "}
          <h2>Rehearse your project</h2>
          <p>
            Paste one project line from your résumé without personal details.
            Recording stays in this tab. Stop within 90 seconds.
          </p>
          <label>
            Project or résumé bullet
            <input
              disabled={recording}
              value={project}
              onChange={(e) => {
                write(e.target.value);
                show(undefined);
                save(undefined);
              }}
              placeholder="Built a Java attendance tracker"
            />
          </label>
        </>
      )}
      <h3>{questions[round]}</h3>
      <div className="row">
        {typeof speechSynthesis !== "undefined" && (
          <button
            disabled={recording}
            onClick={() => {
              speechSynthesis.cancel();
              speechSynthesis.speak(
                new SpeechSynthesisUtterance(questions[round]),
              );
            }}
          >
            Hear question
          </button>
        )}
        <button className="primary" disabled={pending} onClick={record}>
          {recording ? "Stop recording" : "Record answer"}
        </button>
      </div>
      {clip && <audio controls src={clip} />}{" "}
      {error && <p role="alert">{error}</p>}
      <label>
        Your transcript or typed answer
        <textarea
          rows={4}
          value={answer}
          onChange={(e) => {
            type(e.target.value);
            show(undefined);
          }}
          placeholder="Listen back and type what you said, or use keyboard dictation."
        />
      </label>
      <p>
        Local wording checks only. Audio, accuracy and accent are not graded.
      </p>
      <button
        disabled={!answer.trim() || recording}
        onClick={() =>
          show(speaking ? communication(answer) : critique(answer, topic))
        }
      >
        Review transcript
      </button>
      {feedback && (
        <div className="solution" role="status">
          <b>
            {feedback.words} words · {feedback.tips.length} suggestions{" "}
            {prior !== undefined && " · Previous attempt " + prior}
          </b>
          {feedback.tips.map((t) => (
            <p key={t}>{t}</p>
          ))}
          {!feedback.tips.length && (
            <p>Now defend your answer with a concrete example.</p>
          )}
        </div>
      )}
      <div className="row">
        {feedback && (
          <button
            disabled={recording}
            onClick={() => {
              save(feedback.tips.length);
              show(undefined);
              type("");
              setClip("");
            }}
          >
            Retry answer
          </button>
        )}
        <button
          disabled={recording}
          onClick={() => {
            next((round + 1) % questions.length);
            save(undefined);
            show(undefined);
            type("");
            setClip("");
          }}
        >
          Next interview question
        </button>
      </div>
    </section>
  );
}
