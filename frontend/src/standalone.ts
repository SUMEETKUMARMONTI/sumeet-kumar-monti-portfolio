import { bank, sets, drills } from "./practice.json";
export function practice(company: string, role: string, answers?: number[]) {
  const ids = sets[(company + "/" + role) as keyof typeof sets];
  const review = ids.map((id, i) => ({
    ...bank[String(id) as keyof typeof bank],
    selected: answers?.[i] ?? -1,
  }));
  const hits = review.filter((q) => q.selected === q.correct).length;
  const skipped = review.filter((q) => q.selected === -1).length;
  const missed = new Map<string, number>();
  for (const { question, selected, correct } of review)
    if (selected >= 0 && selected !== correct)
      missed.set(question.topic, (missed.get(question.topic) || 0) + 1);
  const gaps = Array.from(missed, ([topic, count]) => ({
    ...drills[topic as keyof typeof drills],
    missed: count,
  }))
    .sort((a, b) => b.missed - a.missed)
    .slice(0, 3);
  return {
    estimate: skipped > 5 ? null : hits * 10,
    hits,
    skipped,
    gaps,
    review,
  };
}
