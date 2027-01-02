import { Metrics } from "./privacy";
import { Experiences } from "./experiences";
import { QuickAdmin } from "./quick";
import { useEffect, useState } from "react";
import { api, type Target, type Item } from "./api";
import { Library } from "./tools";
type Overview = {
  users: {
    name: string;
    email: string;
    enabled: boolean;
    role: string;
    id: number;
  }[];
  attempts: number;
  usage: unknown[];
  audit: unknown[];
};
export function Admin({ targets }: { targets: Target[] }) {
  const [id, select] = useState(1),
    [text, edit] = useState(""),
    [search, find] = useState(""),
    [n, page] = useState(0),
    [questions, set] = useState<(Item & { status: string })[]>([]),
    [data, show] = useState<Overview>(),
    [msg, notice] = useState("");
  function reload() {
    api<Overview>("admin/overview").then(show);
    api<(Item & { status: string })[]>(
      "admin/questions?page=" + n + "&search=" + encodeURIComponent(search),
    ).then(set);
  }
  useEffect(reload, [n, search]);
  useEffect(() => {
    api("targets/" + id).then((x) => edit(JSON.stringify(x, null, 2)));
  }, [id]);
  return (
    <>
      <Experiences admin />
      <QuickAdmin />
      <AiMetrics />
      <Metrics />
      <section className="panel">
        <h2>{data?.attempts} completed attempts</h2>
        {data?.users.map((u) => (
          <div className="between" key={u.id}>
            {u.email}{" "}
            {u.role === "STUDENT" && (
              <button
                onClick={async () => {
                  await api(
                    "admin/users/" + u.id + "?enabled=" + !u.enabled,
                    "PUT",
                  );
                  reload();
                }}
              >
                {u.enabled ? "Disable" : "Enable"}
              </button>
            )}
          </div>
        ))}
        <details>
          <summary>Audit & AI usage</summary>
          <pre>{JSON.stringify([data?.audit, data?.usage], null, 2)}</pre>
        </details>
      </section>
      <details className="panel">
        <summary>Edit skill matrix</summary>
        <select onChange={(e) => select(+e.target.value)}>
          {targets.map((t) => (
            <option value={t.id} key={t.id}>
              {t.role} · {t.company} · {t.band}
            </option>
          ))}
        </select>
        <textarea
          rows={15}
          value={text}
          onChange={(e) => edit(e.target.value)}
        />
        <button
          onClick={async () => {
            await api("admin/targets/" + id, "PUT", JSON.parse(text));
            notice("Matrix saved");
          }}
        >
          Save matrix
        </button>
        {msg}
      </details>
      <details className="panel">
        <summary>Manage resources</summary>
        <Library admin />
      </details>
      <section className="panel">
        <h2>Question bank</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              fields = Object.fromEntries(new FormData(form));
            await api("admin/questions", "POST", {
              ...fields,
              choices: String(fields.choices).split("|"),
            });
            form.reset();
            reload();
          }}
        >
          {["skill", "topic", "prompt", "choices", "answer", "explanation"].map(
            (f) => (
              <input
                required
                key={f}
                placeholder={
                  f === "choices" ? "Four options separated by |" : f
                }
                name={f}
              />
            ),
          )}
          <select name="difficulty">
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
          </select>
          <input type="hidden" name="kind" value="MCQ" />
          <button>Create MCQ draft</button>
          <button
            type="button"
            onClick={async () => {
              const skill = prompt("Exact skill name");
              if (skill) {
                await api("admin/generate", "POST", { text: skill });
                reload();
              }
            }}
          >
            Generate with AI
          </button>
        </form>
        <input
          placeholder="Search prompts"
          onChange={(e) => {
            page(0);
            find(e.target.value);
          }}
        />
        <div className="row">
          <button disabled={!n} onClick={() => page(n - 1)}>
            Previous
          </button>
          {n + 1}
          <button disabled={questions.length < 25} onClick={() => page(n + 1)}>
            Next
          </button>
        </div>
        {questions.map((q) => (
          <details key={q.id}>
            <summary>
              {q.status} · {q.prompt}
            </summary>
            <p>{q.choices.join(" · ")}</p>
            <b>{q.answer}</b>
            <p>{q.explanation}</p>
            {[true, false].map((ok) => (
              <button
                key={String(ok)}
                onClick={async () => {
                  await api(
                    "admin/questions/" + q.id + "?approved=" + ok,
                    "PUT",
                  );
                  reload();
                }}
              >
                {ok ? "Approve" : "Retire"}
              </button>
            ))}
          </details>
        ))}
      </section>
    </>
  );
}

function AiMetrics() {
  const [m, set] = useState<Record<string, number | string[]>>(),
    [error, warn] = useState(false);
  function refresh() {
    api<Record<string, number | string[]>>("admin/ai-metrics")
      .then((x) => {
        set(x);
        warn(false);
      })
      .catch(() => warn(true));
  }
  useEffect(refresh, []);
  return (
    <section className="panel">
      <div className="between">
        <h2>AI operations</h2>
        <button onClick={refresh}>Refresh metrics</button>
      </div>
      <p>
        Since server start ·{" "}
        {String(m?.providers || "") || "No configured provider"}
      </p>
      {error && <p role="alert">Could not refresh AI metrics.</p>}
      <div className="row">
        {Object.entries({
          calls: "Provider calls",
          meanMs: "Mean latency (ms)",
          errors: "Errors",
          limited: "Rate limits",
          fallbacks: "Fallback attempts",
          cacheHits: "Cache hits",
          reports: "Feedback flags",
        }).map(([key, label]) => (
          <div className="panel" key={key}>
            {label}
            <h3>{m?.[key] ?? "—"}</h3>
          </div>
        ))}
      </div>
    </section>
  );
}
