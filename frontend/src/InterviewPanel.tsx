import { Dictation } from "./Dictation";
import { useState, useEffect } from "react";
import { api } from "./api";
import type { Interview } from "./tools";
import { FlagProblem } from "./privacy";
const terms = [
  "Java",
  "Python",
  "Spring Boot",
  "SQL",
  "PostgreSQL",
  "JavaScript",
  "React",
  "Docker",
  "Git",
  "REST",
  "Django",
  "FastAPI",
  "Machine learning",
  "E-commerce",
  "Chatbot",
  "Portfolio",
  "Placement",
  "Dashboard",
  "Android",
  "Node.js",
  "MongoDB",
  "AWS",
  "MySQL",
  "TypeScript",
  "Linux",
  "HTML",
  "CSS",
  "Kubernetes",
  "Redis",
  "DSA",
  "OOP",
  "DBMS",
  "Spring Security",
  "NoSQL",
  "Kafka",
  "Hibernate",
  "JUnit",
  "JPA",
  "C++",
  "Networking",
  "Pandas",
  "Excel",
  "TensorFlow",
  "Data analysis",
];
export function resumeTags(text: string) {
  return terms
    .filter((s) =>
      new RegExp(
        "\\b" + s.replaceAll(".", "\\.").replaceAll("+", "\\+") + "(?!\\w)",
        "i",
      ).test(text),
    )
    .slice(0, 12);
}
type Feedback = {
  response: { feedback: string; betterAnswer: string; followUp: string };
  structureScore: number | null;
  signals: string[];
};
export function InterviewPanel() {
  const [list, set] = useState<Interview[]>([]),
    [mode, select] = useState("HR"),
    [n, next] = useState(0);
  const [tags, profile] = useState<string[]>([]),
    [consent, allow] = useState(false),
    [custom, question] = useState(""),
    [answer, write] = useState(""),
    [previous, retry] = useState("");
  const [result, show] = useState<Feedback>(),
    [busy, lock] = useState(false),
    [notice, say] = useState(""),
    [reported, report] = useState(false);
  useEffect(() => {
    api<Interview[]>("interviews")
      .then(set)
      .catch(() =>
        say(
          "Could not load the question bank. Practise with the starter question.",
        ),
      );
  }, []);
  const items = list.filter(
      (x) => (x.skill === "HR Interview") === (mode === "HR"),
    ),
    saved = items[n];
  const current =
    custom ||
    saved?.prompt ||
    "Explain a project you built. How did you test it?";
  function reset(prompt = "") {
    question(prompt);
    show(undefined);
    write("");
    retry("");
    report(false);
    say("");
  }
  async function ask(opening: boolean) {
    if (!consent || busy) return;
    lock(true);
    say("");
    report(false);
    try {
      const r = await api<Feedback>("ai/interview", "POST", {
        mode,
        tags,
        consent,
        question: opening ? "" : current,
        answer: opening ? "" : answer.trim(),
        previous: opening ? "" : previous,
      });
      if (opening) reset(r.response.followUp);
      else show(r);
    } catch (e) {
      say(
        (e as Error).message +
          " · Local review guide: " +
          ((!custom && saved?.explanation) ||
            "State the problem, describe your own action, explain why and show how you verified the result."),
      );
    } finally {
      lock(false);
    }
  }
  return (
    <section className="panel interviewPanel">
      <div className="row">
        {["HR", "Technical"].map((x) => (
          <button
            key={x}
            disabled={busy}
            aria-pressed={mode === x}
            className={mode === x ? "active" : ""}
            onClick={() => {
              select(x);
              next(0);
              reset();
            }}
          >
            {x}
          </button>
        ))}
        <button
          disabled={busy || !items.length}
          onClick={() => {
            next((n + 1) % items.length);
            reset();
          }}
        >
          Next question
        </button>
      </div>
      <details open>
        <summary>Personalise with your résumé</summary>
        <p>
          Paste skills or projects. Only the tags below can leave this field.
          The text stays in this tab.
        </p>
        <textarea
          aria-label="Résumé skills and projects"
          placeholder="Paste skills and projects here"
          rows={3}
          disabled={busy}
          maxLength={20000}
          onChange={(e) => {
            profile(resumeTags(e.target.value));
            allow(false);
            reset();
          }}
        />
        <div className="row">
          {tags.map((t) => (
            <button
              key={t}
              disabled={busy}
              aria-label={"Remove " + t}
              onClick={() => {
                profile(tags.filter((x) => x !== t));
                allow(false);
                reset();
              }}
            >
              {t} ×
            </button>
          ))}
        </div>
        <p>
          {tags.length
            ? "Remove any unwanted tags."
            : "No recognised tags. You can use the saved questions below."}
        </p>
      </details>
      <label className="row">
        <input
          type="checkbox"
          style={{ width: "auto" }}
          checked={consent}
          disabled={busy}
          onChange={(e) => allow(e.target.checked)}
        />
        I agree to send the displayed tags, question, answer and any retry to
        the configured AI service, including Gemini and Groq fallback. Free
        services may retain inputs. I have removed names and contact information
        from my answers.
      </label>
      <button
        disabled={!consent || !tags.length || busy}
        onClick={() => ask(true)}
      >
        Generate résumé question
      </button>
      <h2>{current}</h2>
      {custom ? (
        <small>AI-generated question</small>
      ) : (
        saved && (
          <>
            <FlagProblem prompt={saved.prompt} />
            <details key={current}>
              <summary>Review guide</summary>
              {saved.explanation}
            </details>
          </>
        )
      )}
      <Dictation
        key={current}
        disabled={busy}
        append={(words) => {
          write((old) => (old + " " + words).trim().slice(0, 3000));
          show(undefined);
        }}
      />
      <label>
        Your response
        <textarea
          rows={5}
          maxLength={3000}
          disabled={busy}
          value={answer}
          onChange={(e) => {
            write(e.target.value);
            show(undefined);
          }}
        />
      </label>
      <div className="row">
        <button
          className="primary"
          disabled={!consent || !answer.trim() || busy}
          onClick={() => ask(false)}
        >
          {busy
            ? "Thinking…"
            : previous
              ? "Compare my retry"
              : "Get feedback & follow-up"}
        </button>
        {(result || custom) && (
          <button
            disabled={busy || reported}
            onClick={async () => {
              try {
                await api("ai/interview/report", "POST", {});
                report(true);
              } catch {
                say("Could not send the report. Please retry.");
              }
            }}
          >
            {reported ? "Reported" : "Report AI feedback"}
          </button>
        )}
      </div>
      <p role="status">{notice}</p>
      {result && (
        <article className="panel" aria-live="polite">
          <h3>Answer structure · {result.structureScore}/100</h3>
          <progress max={100} value={result.structureScore ?? 0} />
          <p>
            Java checks English keywords for context, action, reasoning and
            evidence. Each is worth 25. This does not measure correctness or
            affect readiness.
          </p>
          <strong>Detected · {result.signals.join(", ") || "None"}</strong>
          <h3>AI-generated feedback</h3>
          <p>{result.response.feedback}</p>
          <h3>Suggested answer</h3>
          <p>{result.response.betterAnswer}</p>
          <h3>Follow-up</h3>
          <p>{result.response.followUp}</p>
          <div className="row">
            <button
              disabled={busy}
              onClick={() => {
                retry(answer);
                show(undefined);
                say("Edit your answer above and compare it.");
              }}
            >
              Retry this answer
            </button>
            <button
              disabled={busy}
              onClick={() => reset(result.response.followUp)}
            >
              Answer follow-up
            </button>
          </div>
        </article>
      )}
    </section>
  );
}
