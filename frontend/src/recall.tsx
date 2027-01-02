import { FlagProblem } from "./privacy";
import { useState, useRef } from "react";
import { Layers, X } from "lucide-react";
import { api, type Entry } from "./api";
export function spaced(stage: string | null, remembered: boolean) {
  const [topic, step] = (stage || "General").split("|");
  const next = remembered ? Math.min(3, Number(step || 0) + 1) : 0;
  return { days: [1, 3, 7, 14][next], stage: topic + "|" + next };
}
export function Recall({
  items,
  today,
  sync,
}: {
  items: Entry[];
  today: string;
  sync: () => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [deck, deal] = useState<Entry[]>([]);
  const [shown, reveal] = useState(false);
  const [busy, lock] = useState(false);
  const [error, warn] = useState("");
  const all = items
    .filter((x) => x.kind === "Revision" && !x.done)
    .sort((a, b) => (a.due || "").localeCompare(b.due || ""));
  const [topic, filter] = useState("");
  const topics = Array.from(
    new Set(all.map((x) => (x.stage || "General").split("|")[0])),
  );
  const subset = all.filter(
    (x) => !topic || (x.stage || "General").split("|")[0] === topic,
  );
  const due = subset.filter((x) => !x.due || x.due <= today);
  const card = deck[0];
  if (!all.length && !dialog.current?.open) return null;
  function open() {
    deal((due.length ? due : subset).slice(0, 5));
    reveal(false);
    warn("");
    dialog.current?.showModal();
  }
  async function review(days: number, stage?: string) {
    lock(true);
    warn("");
    const { id, ...entry } = card;
    try {
      const next = new Date(Date.parse(today) + days * 86400000)
        .toISOString()
        .slice(0, 10);
      await api("entries/" + id, "PUT", {
        ...entry,
        stage: stage || entry.stage,
        due: days ? next : entry.due,
        done: !days,
      });
      await sync();
      deal(deck.slice(1));
      reveal(false);
    } catch {
      warn("Couldn’t confirm the update. Retry or reload to check your queue.");
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <section className="panel between recall">
        <Layers />
        <div className="grow">
          <h2>Mistake notebook</h2>
          <select
            aria-label="Weak topic"
            value={topic}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">All topics</option>
            {topics.map((t) => (
              <option key={t} value={t}>
                {t} (
                {
                  all.filter((x) => (x.stage || "General").split("|")[0] === t)
                    .length
                }
                )
              </option>
            ))}
          </select>
          <p>
            {due.length
              ? due.length + " due for review"
              : subset.length
                ? subset.length + " scheduled · next review " + subset[0]?.due
                : "No pending cards for this topic"}
          </p>
        </div>
        <button disabled={!subset.length} onClick={open}>
          {due.length ? "Review now" : "Review early"}
        </button>
      </section>
      <dialog
        ref={dialog}
        className="recallBox"
        aria-label="Recall practice"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <div className="between">
          <small>RECALL PRACTICE</small>
          <button
            disabled={busy}
            aria-label="Close review"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        {card ? (
          <div key={card.id}>
            <p>{deck.length} left in this round · No score changes</p>
            <h2>{card.title}</h2>
            <label>
              Try from memory
              <textarea
                rows={4}
                placeholder="Write your reasoning. This draft clears after review."
              />
            </label>
            {!shown ? (
              <button className="primary" onClick={() => reveal(true)}>
                Show answer
              </button>
            ) : (
              <>
                <div className="solution">
                  <b>Answer and explanation</b>
                  <p>{card.body}</p>
                  <FlagProblem prompt={card.title} />
                </div>
                <p>How did you do from memory?</p>
                <div className="row">
                  {[false, true].map((ok) => {
                    const next = spaced(card.stage, ok);
                    return (
                      <button
                        disabled={busy}
                        key={String(ok)}
                        onClick={() => review(next.days, next.stage)}
                      >
                        {ok ? "Remembered" : "Missed"} · +{next.days}d
                      </button>
                    );
                  })}
                </div>
                <p>Or choose your own interval</p>
                <div className="row">
                  {[1, 3, 7, 0].map((n) => (
                    <button
                      key={n}
                      className={n ? "" : "primary"}
                      disabled={busy}
                      onClick={() => review(n)}
                    >
                      {n === 1 ? "Tomorrow" : n ? n + " days" : "Mark learned"}
                    </button>
                  ))}
                </div>
              </>
            )}
            {error && <p role="alert">{error}</p>}
          </div>
        ) : (
          <div role="status">
            <h2>Round complete</h2>
            <p>Your revision queue is up to date.</p>
            <button className="primary" onClick={() => dialog.current?.close()}>
              Back to dashboard
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
