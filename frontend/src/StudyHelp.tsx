import { useState } from "react";
import { api, type Item } from "./api";
type Advice = { first: string; second: string; third: string };
export function ReportAI() {
  const [status, set] = useState("Report AI feedback");
  return (
    <button
      className="link"
      disabled={status === "Reported"}
      onClick={() =>
        api("ai/report", "POST", {})
          .then(() => set("Reported"))
          .catch(() => set("Retry report"))
      }
    >
      {status}
    </button>
  );
}
export function StudyHelp({
  attempt,
  item,
  submitted,
}: {
  attempt: number;
  item: Item;
  submitted: boolean;
}) {
  const [review, set] = useState<Advice>(),
    [error, say] = useState(""),
    [busy, lock] = useState(false);
  async function check() {
    if (
      !confirm(
        "Send your submitted code and problem to the AI provider? Cancel if your code contains personal information or secrets.",
      )
    )
      return;
    lock(true);
    say("");
    try {
      set(
        await api<Advice>("ai/review", "POST", {
          attempt,
          question: item.id,
          consent: true,
        }),
      );
    } catch {
      say(
        "No review available. Older attempts may have no saved submission. Use the saved explanation below.",
      );
    } finally {
      lock(false);
    }
  }
  return (
    <>
      {submitted && ["CODE", "SQL"].includes(item.kind) && !review && (
        <button disabled={busy} onClick={check}>
          {busy ? "Reviewing…" : "Review submitted code"}
        </button>
      )}
      {error && <p role="status">{error}</p>}
      {review && (
        <section>
          <small>AI-generated review</small>
          <h4>Potential bugs</h4>
          <p>{review.first}</p>
          <h4>Complexity</h4>
          <p>{review.second}</p>
          <h4>Try next</h4>
          <p>{review.third}</p>
          <ReportAI />
        </section>
      )}
      {item.correct ? (
        <>
          <b>{item.answer}</b>
          <p>{item.explanation}</p>
        </>
      ) : (
        <Revision attempt={attempt} item={item} />
      )}
    </>
  );
}
function Revision({ attempt, item }: { attempt: number; item: Item }) {
  const [hints, set] = useState<string[]>([]),
    [level, next] = useState(0),
    [local, fallback] = useState(false),
    [busy, lock] = useState(false),
    [language, choose] = useState("English"),
    [simple, show] = useState<Advice>(),
    [error, say] = useState("");
  async function request(kind: string) {
    lock(true);
    say("");
    try {
      const response = await api<Advice>("ai/" + kind, "POST", {
        attempt,
        question: item.id,
        language,
      });
      if (kind === "simple") show(response);
      else set([response.first, response.second, response.third]);
    } catch {
      if (kind === "simple")
        say("AI unavailable. The saved explanation is above.");
      else {
        fallback(true);
        set([
          "Identify the " + item.skill + " concept this question tests.",
          "Try the smallest example and predict its result.",
          item.choices.length
            ? "Eliminate choices that fail your example."
            : "Check boundaries, empty inputs and repeated values.",
        ]);
      }
    } finally {
      lock(false);
      if (kind === "hints") next(1);
    }
  }
  return (
    <div>
      {level > 0 && (
        <>
          <small>{local ? "Local hints" : "AI-generated hints"}</small>
          <ol>
            {hints.slice(0, level).map((h, i) => (
              <li key={i}>
                {i + 1}. {h}
              </li>
            ))}
          </ol>
          {!local && <ReportAI />}
        </>
      )}
      {level < 3 && (
        <button
          disabled={busy}
          onClick={() => (level ? next(level + 1) : request("hints"))}
        >
          Hint {level + 1} of 3
        </button>
      )}
      <details>
        <summary>Show saved solution</summary>
        <b>{item.answer}</b>
        <p>{item.explanation}</p>
        <div className="row">
          <select
            aria-label="Explanation language"
            disabled={busy}
            value={language}
            onChange={(e) => {
              choose(e.target.value);
              show(undefined);
              say("");
            }}
          >
            <option>English</option>
            <option>Hinglish</option>
          </select>
          <button disabled={busy} onClick={() => request("simple")}>
            Explain simply
          </button>
        </div>
        {simple && (
          <>
            <small>AI-generated · {language}</small>
            <p>{simple.first}</p>
            <p>{simple.second}</p>
            <p>{simple.third}</p>
            <ReportAI />
          </>
        )}
        <p role="status">{error}</p>
      </details>
      {busy && <p role="status">Preparing guidance…</p>}
    </div>
  );
}
