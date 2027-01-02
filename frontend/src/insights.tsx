import { useState } from "react";
import { CalendarClock, ArrowRight } from "lucide-react";
import type { History, Entry } from "./api";
import { day } from "./plan";

export const stages = ["Saved", "Applied", "Interview", "Offer", "Closed"];
export function nextAction(items: Entry[]) {
  return items
    .filter((e) => e.kind === "Application" && e.stage !== "Closed" && e.due)
    .sort((a, b) => a.due!.localeCompare(b.due!))[0];
}
export function FollowUp({
  items,
  open,
}: {
  items: Entry[];
  open: () => void;
}) {
  const next = nextAction(items);
  if (!next) return null;
  const date = next.due!;
  return (
    <button className="follow" onClick={open}>
      <CalendarClock />
      <span>
        <b>
          {date < day() ? "Past due" : date === day() ? "Today" : "Next action"}{" "}
          · {date}
        </b>
        <br />
        {next.title} · {next.stage}
      </span>
      <ArrowRight />
    </button>
  );
}
export function Pipeline({
  items,
  selected,
  choose,
  edit,
}: {
  items: Entry[];
  selected: string;
  choose: (s: string) => void;
  edit: (x: Entry) => void;
}) {
  const totals = stages.map((s) => items.filter((e) => e.stage === s).length);
  const next = nextAction(items);
  return (
    <section className="panel pipeline">
      <div className="driveTitle">
        <h2>Application pipeline</h2>
        <span>{items.length} total</span>
      </div>
      <div className="columnsChart">
        {stages.map((s, i) => (
          <button
            key={s}
            aria-pressed={selected === s}
            onClick={() => choose(s === selected ? "" : s)}
          >
            <b>{totals[i]}</b>
            <span>
              <i
                style={{
                  height: (totals[i] / Math.max(1, ...totals)) * 100 + "%",
                }}
              />
            </span>
            {s}
          </button>
        ))}
      </div>
      <p>
        {selected
          ? "Showing " + selected + " · Select the stage again to clear."
          : "Select a stage to filter your applications."}
      </p>
      <FollowUp
        items={items}
        open={() => {
          if (next) edit(next);
        }}
      />
    </section>
  );
}
export function Activity({
  history,
  view,
}: {
  history: History[];
  view: (id: number) => void;
}) {
  const dates = Array.from({ length: 84 }, (_, i) => day(i - 83));
  const [selected, select] = useState(day());
  const counts = dates.map((date) =>
    history.filter((h) => h.score !== null && h.created.slice(0, 10) === date),
  );
  const list = counts[dates.indexOf(selected)] || [];
  return (
    <section className="panel activity">
      <div className="driveTitle">
        <h2>Practice calendar</h2>
        <span>
          {counts.filter((d) => d.length).length} active days · Last 12 weeks
        </span>
      </div>
      <p>Completed tests by start date. Select a square to review that day.</p>
      <div className="heat">
        {dates.map((date, i) => (
          <button
            key={date}
            title={date + " · " + counts[i].length + " tests"}
            aria-label={date + " · " + counts[i].length + " tests"}
            aria-pressed={date === selected}
            data-count={Math.min(counts[i].length, 3)}
            onClick={() => select(date)}
          />
        ))}
      </div>
      <div className="legend">
        {["None", "1", "2", "3+"].map((v, i) => (
          <span key={v}>
            <i data-count={i} />
            {v}
          </span>
        ))}
      </div>
      <b>{selected}</b>
      {list.length ? (
        list.map((h) => (
          <button key={h.id} className="quick" onClick={() => view(h.id)}>
            {h.kind} · {Math.round(h.score!)}% <ArrowRight />
          </button>
        ))
      ) : (
        <p>No completed tests started on this date.</p>
      )}
    </section>
  );
}
