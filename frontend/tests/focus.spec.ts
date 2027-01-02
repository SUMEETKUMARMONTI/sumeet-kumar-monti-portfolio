import { test, expect } from "@playwright/test";
import { daily } from "../src/daily";
test("gaps retain their priority ahead of unrelated drills", () => {
  const plan = daily(
    "2026-02-02",
    15,
    "SDE",
    [],
    undefined,
    ["Python", "SQL"],
    [],
    ["d4", "d1"],
  );
  expect(plan.map((x) => x.title)).toEqual(["Python", "SQL"]);
});
test("a missed drill returns once and interview notes guide the next block", () => {
  const drill = daily("2026-02-01", 10, "SDE", [], undefined, ["SQL"], [])[0];
  const review = {
    id: 2,
    title: drill.prompt,
    stage: "SQL",
    kind: "Revision",
    due: "2026-02-02",
    body: drill.answer,
    done: false,
  };
  const job = {
    ...review,
    id: 3,
    title: "Graduate role",
    due: "2026-02-09",
    stage: "Interview",
    kind: "Application",
    body: "React",
  };
  const plan = daily(
    "2026-02-02",
    30,
    "SDE",
    [review, job],
    undefined,
    ["SQL"],
    [],
  );
  expect(plan.filter((x) => x.prompt === drill.prompt)).toHaveLength(1);
  expect(plan[1].title).toBe("React");
});
test("practice, pause and schedule another attempt", async ({ page }) => {
  const b = (name: string) =>
    page.getByRole("button", { name, exact: true }).first();
  await page.goto("/");
  await b("Create a student account").click();
  await page.getByLabel("Name", { exact: true }).fill("Anika");
  await page.getByLabel("Email").fill("orbit" + Date.now() + "@example.org");
  await page.getByLabel("Password").fill("ExamplePass12345");
  await b("Register").click();
  await page.getByRole("radio", { name: "Java Developer" }).check();
  await b("Continue").click();
  await page.getByRole("radio", { name: "Service-Based" }).check();
  await b("Continue").click();
  await page.getByRole("radio").first().check();
  await b("Save and view skills").click();
  await b("Dashboard").click();
  await page.getByLabel("Available today").selectOption("15");
  await b("Start 10-minute practice").click();
  await b("Pause").click();
  await page
    .getByLabel("Your attempt")
    .fill("I would use a final field and avoid setters.");
  await b("Show solution").click();
  for (const width of [360, 1366]) {
    await page.setViewportSize({ width, height: width === 360 ? 800 : 900 });
    const box = page.getByRole("dialog", { name: "Focus practice" });
    expect(await box.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
      true,
    );
    if (process.env.STUDY_CAPTURES)
      await page.screenshot({
        path: process.env.STUDY_CAPTURES + "/focus-" + width + ".png",
      });
  }
  await b("Resume").click();
  await b("Retry tomorrow").click();
  await expect(
    page.getByText("Saved in Mistake notebook for tomorrow."),
  ).toBeVisible();
  await page.reload();
  await expect(b("Start 5-minute practice")).toBeVisible();
  await b("Review early").click();
  await expect(page.locator(".recallBox h2").first()).toContainText(
    "immutable",
  );
});
