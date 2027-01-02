import { ReportAI } from "./StudyHelp";
import { InterviewPanel, resumeTags } from "./InterviewPanel";

import { Planner } from "./planner";
import { jobRole } from "./plan";
import { Experiences } from "./experiences";
import { Voice } from "./voice";
import { Pipeline, stages } from "./insights";
import { Skeleton } from "./components/ui/skeleton";
import { lazy, Suspense } from "react";
const Message = lazy(() => import("./markdown"));
import { useState, useEffect } from "react";
import { api, type Skill, type Entry, type Target, type Item } from "./api";
type Resource = {
  id: number;
  provider: string;
  skill: string;
  language: string;
  level: string;
  kind: string;
  url: string;
  status: string;
};
export type Interview = {
  skill: string;
  prompt: string;
  answer: string;
  explanation: string;
};
type Props = {
  page: number;
  entries: Entry[];
  sync: () => Promise<void>;
  complete: (x: Entry) => Promise<void>;
  skills: Skill[];
};
export function Library({ admin = false }) {
  const [list, set] = useState<Resource[]>([]),
    [search, find] = useState(""),
    [saved, mark] = useState<number[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  function load() {
    setState("loading");
    api<Resource[]>("resources")
      .then((rows) => {
        set(rows);
        setState("ready");
      })
      .catch(() => setState("failed"));
  }
  useEffect(load, []);
  const keys = ["skill", "level", "language", "kind"] as const;
  const [filters, apply] = useState<Record<string, string>>({});
  const filtered = list
    .filter((r) =>
      search
        .toLowerCase()
        .split(" ")
        .every((word) =>
          Object.values(r).join(" ").toLowerCase().includes(word),
        ),
    )
    .filter((r) => keys.every((k) => !filters[k] || filters[k] === r[k]));

  return (
    <>
      {admin && (
        <form
          className="panel"
          onSubmit={async (e) => {
            e.preventDefault();
            let f = e.currentTarget;
            await api(
              "admin/resources",
              "POST",
              Object.fromEntries(new FormData(f)),
            );
            f.reset();
            load();
          }}
        >
          {["provider", "skill", "level", "language", "kind", "url"].map(
            (k) => (
              <input key={k} name={k} placeholder={k} required />
            ),
          )}
          <button>Add resource</button>
        </form>
      )}
      <input
        aria-label="Search resources"
        type="search"
        placeholder="Search skill, provider, language, level or type"
        value={search}
        onChange={(e) => find(e.target.value)}
      />
      <div className="filters">
        {keys.map((k) => (
          <label key={k}>
            {k === "kind" ? "Type" : k[0].toUpperCase() + k.slice(1)}
            <select
              value={filters[k] || ""}
              onChange={(e) => apply({ ...filters, [k]: e.target.value })}
            >
              <option value="">All</option>
              {Array.from(new Set(list.map((r) => r[k])))
                .sort()
                .map((v) => (
                  <option key={v}>{v}</option>
                ))}
            </select>
          </label>
        ))}
        <button
          onClick={() => {
            apply({});
            find("");
          }}
        >
          Clear filters
        </button>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        {state === "loading" && (
          <div role="status">
            <span className="sr-only">Loading resources</span>
            <Skeleton className="h-40 w-full" />
          </div>
        )}
        {state === "failed" && (
          <section className="panel" role="alert">
            <p>
              We couldn’t load the resource library. Your filters are saved for
              this retry.
            </p>
            <button onClick={load}>Retry loading resources</button>
          </section>
        )}
        {state === "ready" && (
          <p role="status" className="md:col-span-2">
            {!list.length
              ? "No resources have been published yet."
              : !filtered.length
                ? "No resources match. Clear the filters or try another skill."
                : filtered.length + " of " + list.length + " resources"}
          </p>
        )}
        {state === "ready" &&
          filtered.map((r) => (
            <div className="panel" key={r.id}>
              <small>
                {r.skill} · {r.level}
              </small>
              <h2>{r.provider}</h2>
              <p>
                {r.kind} · {r.language} · {r.status}
              </p>
              <div className="row">
                <a
                  className="link"
                  target="_blank"
                  rel="noreferrer"
                  href={r.url}
                  aria-label={
                    "Visit resource · " +
                    r.provider +
                    " · " +
                    r.skill +
                    " (opens in new tab)"
                  }
                >
                  Visit resource
                </a>
                {admin ? (
                  <>
                    <button
                      onClick={async () => {
                        await api("admin/resources/" + r.id + "/check", "POST");
                        load();
                      }}
                    >
                      Check link
                    </button>
                    <button
                      onClick={async () => {
                        await api("admin/resources/" + r.id, "DELETE");
                        load();
                      }}
                    >
                      Delete
                    </button>
                  </>
                ) : (
                  <button
                    disabled={saved.includes(r.id)}
                    onClick={async () => {
                      await api("entries", "POST", {
                        title: r.provider + " · " + r.skill,
                        kind: "Bookmark",
                        body: r.url,
                      });
                      mark([...saved, r.id]);
                    }}
                  >
                    {saved.includes(r.id) ? "Saved" : "Bookmark"}
                  </button>
                )}
              </div>
            </div>
          ))}
      </div>
    </>
  );
}
export function Coaching({ page, skills }: { page: number; skills: Skill[] }) {
  const [text, write] = useState(""),
    [jd, job] = useState(""),
    [log, add] = useState<string[]>([]),
    [busy, lock] = useState(false);
  const [feature, pick] = useState(
    page === 8 ? "resume" : sessionStorage.mistake ? "explanation" : "mentor",
  );
  const [mistake] = useState(sessionStorage.mistake || "");
  useEffect(() => {
    if (page === 6) sessionStorage.removeItem("mistake");
  }, []);
  function match() {
    const names = Array.from(
      new Set([
        ...skills.map((s) => s.skill),
        "Java",
        "Python",
        "React",
        "Git",
        "JavaScript",
        "SQL",
        "PostgreSQL",
        "TypeScript",
        "Spring Boot",
        "FastAPI",
        "Docker",
        "AWS",
        "Linux",
        "HTML",
        "CSS",
        "REST",
        "Kubernetes",
      ]),
    );
    const has = (s: string, k: string) =>
      new RegExp("\\b" + k + "\\b", "i").test(s);
    const requested = names.filter((k) => has(jd, k));
    return (
      "Local keyword check\nMatched · " +
      (requested.filter((k) => has(text, k)).join(", ") || "None") +
      "\nMissing · " +
      (requested.filter((k) => !has(text, k)).join(", ") || "None")
    );
  }
  const resume = resumeTags(text),
    jobTags = resumeTags(jd);
  const [generated, mark] = useState(false);
  async function ask() {
    if (
      page === 8 &&
      !confirm(
        "Send only the displayed matched and missing tags to Gemini or the configured fallback for a practice plan?",
      )
    )
      return;
    lock(true);
    mark(false);
    const context = feature === "explanation" ? mistake : "";
    try {
      if (page === 8) {
        const { matched, missing, plan } = await api<{
          matched: string[];
          missing: string[];
          plan: { first: string; second: string; third: string };
        }>("ai/resume", "POST", { resume, job: jobTags, consent: true });
        add([
          "Matched · " +
            (matched.join(", ") || "None") +
            "\nMissing · " +
            (missing.join(", ") || "None"),
          "1. " + plan.first + "\n2. " + plan.second + "\n3. " + plan.third,
        ]);
        mark(true);
        return;
      }
      if (feature === "mentor") {
        const history = [...log.slice(-8), "You · " + text];
        let reply = "";
        await api(
          "ai/mentor/stream",
          "POST",
          { text: history.slice(-4).join("\n").slice(-4000) },
          true,
          (chunk) => {
            reply += chunk;
            add([...history, reply]);
          },
        );
        mark(true);
        write("");
        return;
      }
      const result = await api<{ message: string; actions: string[] }>(
        "ai/" + feature,
        "POST",
        {
          text: (
            context +
            "\n" +
            log.slice(-4).join("\n").slice(-4000) +
            "\n" +
            text +
            "\n" +
            (feature === "weekly" ? "Plan this week" : "")
          ).trim(),
        },
      );
      add([
        ...log.slice(-8),
        "You · " + text,
        result.message + "\n" + result.actions.join("\n"),
      ]);
      mark(true);
      write("");
    } catch (e) {
      add([
        ...log.slice(-8),
        (e as Error).message +
          "\n" +
          (page === 8
            ? match()
            : feature === "explanation"
              ? JSON.parse(mistake.split(" Your answer ")[0]).explanation
              : "Open Progress for priorities and Roadmap for daily tasks."),
      ]);
    } finally {
      lock(false);
    }
  }
  return (
    <section className="panel">
      {page === 6 && (
        <div className="row">
          {["mentor", "weekly", ...(mistake ? ["explanation"] : [])].map(
            (f) => (
              <button
                key={f}
                className={f === feature ? "active" : ""}
                onClick={() => {
                  pick(f);
                  add([]);
                }}
              >
                {f === "weekly"
                  ? "Weekly plan"
                  : f === "mentor"
                    ? "Chat"
                    : "Explain mistake"}
              </button>
            ),
          )}
        </div>
      )}
      {page === 8 && (
        <label>
          Job description
          <textarea
            rows={6}
            value={jd}
            disabled={busy}
            onChange={(e) => {
              add([]);
              mark(false);
              job(e.target.value);
            }}
          />
        </label>
      )}
      {page === 6 && feature === "mentor" && (
        <div className="row">
          {[
            "Which skill should I practise first?",
            "Quiz me on SQL joins",
            "How can I explain my project?",
          ].map((q) => (
            <button key={q} onClick={() => write(q)}>
              {q}
            </button>
          ))}
        </div>
      )}
      {generated && (
        <>
          <small>AI-generated guidance</small>
          <ReportAI />
        </>
      )}
      {log.map((line, i) => (
        <Suspense key={i} fallback={<p>{line}</p>}>
          <Message line={line} />
        </Suspense>
      ))}
      <label>
        {page === 8 ? "Résumé text" : "Ask about your preparation"}
        <textarea
          rows={5}
          value={text}
          disabled={busy}
          onChange={(e) => {
            if (page === 8) {
              add([]);
              mark(false);
            }
            write(e.target.value);
          }}
        />
      </label>
      <p>
        {page === 8 ? (
          <>
            Only detected tags are shared after confirmation (up to 12 per
            field). Local comparison stays here.
            <br />
            Résumé · {resume.join(", ") || "No supported tags yet"}
            <br />
            Job · {jobTags.join(", ") || "No supported tags yet"}
          </>
        ) : (
          "AI-generated guidance can be wrong. Avoid sensitive details. Chat clears when you leave."
        )}
      </p>
      <div className="row">
        <button
          className="primary"
          disabled={
            busy ||
            (page === 8 && (!resume.length || !jobTags.length)) ||
            (!text.trim() && !["explanation", "weekly"].includes(feature))
          }
          onClick={ask}
        >
          {busy ? "Thinking…" : page === 8 ? "Analyze with AI" : "Ask mentor"}
        </button>
        {page === 8 && (
          <button
            onClick={() => {
              mark(false);
              add([match()]);
            }}
          >
            Compare locally
          </button>
        )}
      </div>
    </section>
  );
}
export function Tools({ page, entries, sync, complete, skills }: Props) {
  const [stage, filterStage] = useState("");
  const [kind, select] = useState(page === 9 ? "Application" : "Task"),
    [edit, set] = useState<Entry | null>(null),
    [filter, find] = useState("");
  useEffect(() => {
    if (page === 10) sync();
  }, []);
  if (page === 5)
    return (
      <>
        <Experiences />
        <Library />
      </>
    );
  if (page < 9)
    return (
      <>
        {page === 7 && <Voice />}
        {page === 7 ? (
          <InterviewPanel />
        ) : (
          <Coaching key={page} page={page} skills={skills} />
        )}
      </>
    );
  const items = entries.filter(
    (x) =>
      x.kind === kind &&
      (!stage || x.stage === stage) &&
      [x.title, x.body, x.stage]
        .join(" ")
        .toLowerCase()
        .includes(filter.toLowerCase()),
  );
  return (
    <>
      {page === 9 && (
        <Pipeline
          items={entries.filter((x) => x.kind === "Application")}
          selected={stage}
          choose={filterStage}
          edit={(x) => {
            set(x);
            requestAnimationFrame(() =>
              document.querySelector<HTMLInputElement>("[name=title]")?.focus(),
            );
          }}
        />
      )}
      {page === 10 && (
        <div className="row">
          {["Task", "Note", "Bookmark", "Revision", "Roadmap"].map((k) => (
            <button
              key={k}
              className={k === kind ? "active" : ""}
              onClick={() => {
                set(null);
                select(k);
                find("");
              }}
            >
              {k}
            </button>
          ))}
        </div>
      )}
      {(edit || !["Revision", "Roadmap"].includes(kind)) && (
        <form
          key={kind + edit?.id}
          className="panel"
          onSubmit={async (e) => {
            e.preventDefault();
            let form = e.currentTarget,
              fields = Object.fromEntries(new FormData(form));
            await api(
              edit ? "entries/" + edit.id : "entries",
              edit ? "PUT" : "POST",
              {
                ...fields,
                kind,
                due: fields.due || null,
                done: edit?.done || false,
              },
            );
            set(null);
            filterStage("");
            find("");
            form.reset();
            await sync();
          }}
        >
          <input
            name="title"
            required
            defaultValue={edit?.title}
            placeholder={page === 9 ? "Company · role" : "Title"}
          />
          <textarea
            name="body"
            defaultValue={edit?.body}
            placeholder={kind === "Bookmark" ? "URL or text" : "Notes"}
          />
          {page === 9 && (
            <select
              aria-label="Application stage"
              name="stage"
              defaultValue={edit?.stage}
            >
              {stages.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
          <label>
            Next date (optional)
            <input type="date" name="due" defaultValue={edit?.due || ""} />
          </label>
          <button className="primary">
            {edit ? "Update" : "Add"} {kind}
          </button>
          {edit && (
            <button type="button" onClick={() => set(null)}>
              Cancel
            </button>
          )}
        </form>
      )}
      <input
        placeholder="Filter by title, notes or stage"
        value={filter}
        onChange={(e) => find(e.target.value)}
      />
      {!items.length && <p>No matching entries.</p>}
      {items.map((x) => (
        <div className="panel" key={x.id}>
          <small>
            {x.due} {x.stage}
          </small>
          <h3>{x.title}</h3>
          {page === 9 && x.kind === "Application" && (
            <details>
              <summary>Prepare for this application</summary>
              <Planner
                account={"job-" + x.id}
                role={jobRole(x.title)}
                job={x}
              />
            </details>
          )}
          {x.body?.startsWith("https://") ? (
            <a className="link" href={x.body} target="_blank" rel="noreferrer">
              {x.body}
            </a>
          ) : (
            <p>{x.body}</p>
          )}
          <div className="row">
            {["Task", "Roadmap", "Revision"].includes(kind) && (
              <button onClick={() => complete(x)}>
                {x.done ? "Reopen" : "Complete"}
              </button>
            )}
            <button
              onClick={() => {
                set(x);
                scrollTo(0, 0);
              }}
            >
              Edit
            </button>
            <button
              onClick={async () => {
                if (confirm("Delete this entry?")) {
                  await api("entries/" + x.id, "DELETE");
                  set(null);
                  await sync();
                }
              }}
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </>
  );
}
