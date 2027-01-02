import type { Entry, Report } from "./api";
import { drills, recommend, roles } from "./plan";
export type Block = {
  id: string;
  title: string;
  why: string;
  minutes: number;
  prompt: string;
  answer: string;
  entry?: Entry;
};
export function daily(
  today: string,
  minutes: number,
  role: string,
  entries: Entry[],
  report: Report | undefined,
  quick: string[],
  finished: Block[],
  avoid: string[] = [],
) {
  const due = entries
    .filter(
      (x) =>
        !x.done &&
        ["Revision", "Task", "Roadmap"].includes(x.kind) &&
        (!x.due || x.due <= today),
    )
    .sort((a, b) => (a.due || today).localeCompare(b.due || today));
  const upcoming = nextInterview(entries, today);
  const days = upcoming?.due ? daysUntil(today, upcoming.due) : Infinity;
  const gaps = report
    ? report.skills
        .filter((s) => s.score < s.required)
        .sort(
          (a, b) =>
            Number(b.mandatory) - Number(a.mandatory) ||
            (b.required - b.score) * b.weight -
              (a.required - a.score) * a.weight,
        )
        .map((s) => s.skill)
    : quick;
  const tasks = due.map((e) => ({
    id: "e" + e.id,
    title: e.kind === "Revision" ? "Recall a missed question" : e.title,
    why:
      e.due && e.due < today
        ? "Carried forward from " + e.due
        : "Due today · " + e.kind,
    minutes: e.kind === "Revision" ? 5 : 10,
    prompt: e.title,
    answer: e.body,
    entry: e,
  }));
  const ids = recommend(
    Math.max(0, roles.indexOf(role)),
    upcoming ? upcoming.title + " " + upcoming.body : "",
    gaps,
  );
  if (days <= 3) {
    const rehearsal = days <= 1 ? [11, 12] : [11];
    ids.sort((a, b) => priority(b.id, b.rank) - priority(a.id, a.rank));
    function priority(id: number, rank: number) {
      return rehearsal.includes(id)
        ? (days <= 1 ? 5 : 1.5) - rehearsal.indexOf(id)
        : rank;
    }
  }
  const queued = new Set(
    due.filter((x) => x.kind === "Revision").map((x) => x.title),
  );
  const exercises = ids
    .filter(({ id }) => !queued.has(drills[id][2]))
    .map(({ id, rank }) => ({
      rank,
      id: "d" + id,
      title: drills[id][0],
      prompt: drills[id][2],
      answer: drills[id][3],
      minutes: 10,
      why:
        days <= 3 && (id === 11 || id === 12)
          ? "Interview rehearsal · " + upcoming?.due
          : rank >= 2
            ? "Interview · " + upcoming?.title + " · " + upcoming?.due
            : rank
              ? report
                ? "Below your assessment target"
                : "Missed in Quick Check"
              : "Core practice for " + role,
    }))
    .sort((a, b) =>
      days <= 3
        ? 0
        : b.rank - a.rank ||
          Number(avoid.includes(a.id)) - Number(avoid.includes(b.id)),
    );
  let left = minutes - finished.reduce((a, b) => a + b.minutes, 0);
  const list: Block[] = [];
  for (const task of [
    ...(days <= 1
      ? [...exercises.slice(0, 1), ...tasks.slice(0, 1)]
      : [...tasks.slice(0, 1), ...exercises.slice(0, 1)]),
    ...tasks.slice(1),
    ...exercises.slice(1),
  ]) {
    if (left < 5) break;
    if (finished.some((x) => x.id === task.id)) continue;
    const size = Math.min(task.minutes, left);
    list.push({ ...task, minutes: size });
    left -= size;
  }
  return list;
}

export function daysUntil(today: string, date: string) {
  return Math.round((Date.parse(date) - Date.parse(today)) / 86400000);
}
export function nextInterview(entries: Entry[], today: string) {
  const upcoming = entries
    .filter(
      (x) =>
        x.kind === "Application" &&
        !x.done &&
        x.stage === "Interview" &&
        x.due &&
        x.due >= today,
    )
    .sort((a, b) => a.due!.localeCompare(b.due!))[0];
  return upcoming;
}
