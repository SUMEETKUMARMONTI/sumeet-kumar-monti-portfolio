import { standalone } from "./edition";
import { useState, useEffect } from "react";
import { api, type Entry } from "./api";
export function Privacy({ items }: { items: Entry[] }) {
  const [enabled, set] = useState<boolean | null>(null),
    [msg, say] = useState(""),
    [ready, mark] = useState(false);
  useEffect(() => {
    api<boolean>("consent")
      .then(set)
      .catch(() => say("Preferences unavailable. Reload to retry."));
    navigator.serviceWorker?.ready.then(() => mark(true));
  }, []);
  const cards = items
    .filter((x) => x.kind === "Revision" && !x.done)
    .map((x) => [x.title, x.body]);
  function save(remove: boolean) {
    try {
      if (remove) localStorage.removeItem("offline-cards-v1");
      else localStorage.setItem("offline-cards-v1", JSON.stringify(cards));
      say(
        remove
          ? "Local cards removed."
          : "Saved on this browser. Save again to update.",
      );
    } catch {
      say("Storage unavailable. Check browser settings.");
    }
  }
  return (
    <section className="panel coach">
      <h2>Offline revision</h2>
      <p>
        Install using your browser’s Install app or Add to Home Screen menu.
        Starter cards work offline once loaded. Personal copies stay readable
        after sign-out. Avoid saving on shared devices.
      </p>
      <div className="row">
        <button disabled={!cards.length || !ready} onClick={() => save(false)}>
          Save {cards.length} personal cards
        </button>
        <button onClick={() => save(true)}>Clear local cards</button>
        {ready ? (
          <a href="/revision.html">Open offline deck</a>
        ) : (
          "Waiting for offline support"
        )}
      </div>
      <h3>Optional learning analytics</h3>
      <p>
        Allow admins to see aggregate assessment completion, score changes,
        roadmap completions and returns on days 1 and 7. Turning off removes
        your participation and visit records. Your study history stays.
      </p>
      <button
        disabled={enabled === null}
        aria-pressed={!!enabled}
        onClick={() =>
          api<boolean>("consent?enabled=" + !enabled, "PUT")
            .then((v) => {
              set(v);
              say("Analytics " + (v ? "enabled" : "disabled"));
            })
            .catch(() => say("Could not save. Try again."))
        }
      >
        {enabled ? "Disable" : "Enable"} analytics
      </button>
      <p role="status">{msg}</p>
    </section>
  );
}
export function Metrics() {
  const [stats, set] = useState<Record<string, number | null>>({}),
    [flags, list] = useState<
      { prompt: string; reason: string; created: string }[]
    >([]);
  useEffect(() => {
    api<typeof stats>("admin/metrics").then(set);
    api<typeof flags>("admin/flags").then(list);
  }, []);
  return (
    <section className="panel coach">
      <h2>Learning outcomes</h2>
      <p>
        Opted-in learners only · calendar days in India from consent · first to
        latest completed assessment per learner and target.
      </p>
      <div className="metricGrid">
        {Object.entries(stats).map(([k, v]) => (
          <div key={k}>
            <small>{k.replaceAll("_", " ")}</small>
            <h3>{v ?? "—"}</h3>
          </div>
        ))}
      </div>
      <details>
        <summary>Question issues · latest {flags.length}</summary>
        {flags.map((f, i) => (
          <p key={i}>
            <strong>{f.prompt}</strong> · {f.reason}
          </p>
        ))}
      </details>
    </section>
  );
}
export function FlagProblem({ prompt }: { prompt: string }) {
  const [msg, set] = useState("");
  if (standalone) return null;
  return (
    <div>
      <button
        type="button"
        className="flagQuestion"
        onClick={async () => {
          const reason = window.prompt(
            "Describe the issue without personal details (300 characters max).",
          );
          if (!reason?.trim()) return;
          try {
            await api("flags", "POST", {
              prompt: prompt.slice(0, 600),
              reason: reason.slice(0, 300),
            });
            set("Reported for review.");
          } catch {
            set("Could not send. Please retry.");
          }
        }}
      >
        Report a problem
      </button>{" "}
      <small>{msg || "Review date unavailable"}</small>
    </div>
  );
}
