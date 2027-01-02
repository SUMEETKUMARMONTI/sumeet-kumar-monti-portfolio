import { test, expect } from "@playwright/test";
import { daily } from "../src/daily";
test("overdue blocks fit today's budget", () => {
  const tasks = Array.from({ length: 5 }, (_, id) => ({
    id,
    kind: "Task",
    title: "Task",
    body: "",
    stage: "",
    due: "2026-01-01",
    done: false,
  }));
  const plan = daily("2026-01-04", 15, "SDE", tasks, undefined, ["SQL"], []);
  expect(plan.map((t) => t.minutes)).toEqual([10, 5]);
  expect(plan[0].why).toContain("Carried");
  expect(plan[1].title).toBe("SQL");
  expect(
    daily("2026-01-04", 15, "SDE", tasks, undefined, [], plan),
  ).toHaveLength(0);
});
import { mocks, sectionScore } from "../src/mock";
test("three formats have achievable section targets", () => {
  expect(mocks).toHaveLength(3);
  for (const m of mocks)
    m.sections.forEach((s, i) => {
      expect(s.questions.length).toBeGreaterThanOrEqual(m.cuts[i]);
      expect(sectionScore(m.cuts[i], m.cuts[i])).toBe("Met");
      expect(sectionScore(m.cuts[i] - 1, m.cuts[i])).toBe("Below");
    });
});
import { spaced } from "../src/recall";
test("mistakes return tomorrow and successful recall increases spacing", () => {
  expect(spaced("SQL", true)).toEqual({ days: 3, stage: "SQL|1" });
  expect(spaced("SQL|1", true).days).toBe(7);
  expect(spaced("SQL|2", false).days).toBe(1);
  expect(spaced(null, false).stage).toBe("General|0");
});
import { crash } from "../src/plan";
test("crash plans reserve final rehearsal and narrow short plans", () => {
  for (const days of [7, 15, 30])
    expect(crash(days, days * 2 - 1, 2, [2, 3, 4]).id).toBe(12);
  expect(crash(7, 0, 1, [4, 6]).id).toBe(4);
});
import { critique } from "../src/voice";
test("transcript feedback targets missing evidence", () => {
  expect(critique("I built a portal", "portal").tips.join()).toContain(
    "evidence",
  );
  expect(
    critique(
      "I built a portal because users needed it and verified it",
      "portal",
    ).tips,
  ).toHaveLength(0);
});
import { jobRole } from "../src/plan";
test("job roles distinguish Java from JavaScript", () => {
  expect(jobRole("ABC · Java backend")).toBe("Java Developer");
  expect(jobRole("JavaScript full-stack")).toBe("Full Stack Developer");
  expect(jobRole("Python trainee")).toBe("Python Developer");
  expect(jobRole("JavaScript")).toBe("SDE");
});
import { hints } from "../src/hinglish";
test("every quick question has its own Hinglish explanation", () =>
  expect(new Set(hints).size).toBe(24));
