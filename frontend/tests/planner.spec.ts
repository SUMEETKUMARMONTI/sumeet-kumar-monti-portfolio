import { test, expect } from "@playwright/test";
import { calendar, recommend } from "../src/plan";
test("matches keywords without conflating Java and JavaScript", () => {
  const ranked = recommend(1, "JavaScript, SQL and React", ["React"]);
  expect(ranked[0].id).toBe(3);
  expect(ranked.find((s) => s.id === 2)?.rank).toBe(0);
});
test("guest can build, practise, save, resume and export", async ({ page }) => {
  test.setTimeout(180000);
  await page.goto("/");
  const planner = page.locator("#planner");
  await expect(planner).toBeVisible();
  const capture = async (name: string) => {
    for (const width of [1366, 360]) {
      await page.setViewportSize({ width, height: width === 360 ? 800 : 900 });
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(async () => {
        await document.images[0].decode();
      });
      await page.mouse.move(width - 1, 0);
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBe(width);
      if (process.env.SUMMIT)
        await page.screenshot({
          path: process.env.SUMMIT + "/" + name + width + ".png",
          fullPage: true,
          animations: "disabled",
        });
    }
  };
  await capture("landing");
  await planner.getByText("Full Stack Developer", { exact: true }).click();
  await planner
    .locator("textarea")
    .fill("Experience with PostgreSQL and React. Private text.");
  await planner.locator("select").selectOption("15");
  await planner.getByText("Build my plan").click();
  await expect(planner.locator("h3")).toHaveText("SQL");
  await planner.getByText("Reveal walkthrough").click();
  await expect(planner.locator(".solution")).toContainText("LEFT JOIN");
  await capture("plan");
  await planner.getByText("Mark complete").click();
  await page.reload();
  await expect(planner.locator("h3")).toHaveText("React");
  await expect(planner).toContainText("1 of 7 sessions complete");
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    "Private text",
  );
  const downloading = page.waitForEvent("download");
  await planner.getByText("Download plan").click();
  expect((await downloading).suggestedFilename()).toBe("PrepPath-plan.txt");
  await page.getByLabel("Change theme").click();
  await capture("dark");
});

test("calendar groups pending work by day without adding alerts", () => {
  const file = calendar(1, [
    { date: "2027-02-27", done: false, id: 2 },
    { date: "2027-02-27", done: false, id: 1 },
    { date: "2027-02-28", done: true, id: 5 },
  ]);
  expect(file.match(/BEGIN:VEVENT/g)).toHaveLength(1);
  expect(file).toContain("DTSTART;VALUE=DATE:20270227");
  expect(file).toContain("30 min");
  expect(file).toContain("Java / SQL");
  expect(file).not.toContain("VALARM");
});
