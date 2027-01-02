import { test, expect } from "@playwright/test";
import { paths } from "../src/rounds";
test("round bank has unique options and explanations", () => {
  expect(
    paths.flatMap((p) => p.rounds.flatMap((r) => r.questions)),
  ).toHaveLength(36);
  for (const path of paths)
    for (const stage of path.rounds)
      for (const q of stage.questions) {
        expect(new Set(q.slice(2, 5)).size).toBe(3);
        expect(q[5].length).toBeGreaterThan(15);
      }
});
test("mass hiring, corrections, persistence and IT track", async ({ page }) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/");
  await page.locator(".trackGrid button").nth(1).click();
  await button("Start round").click();
  await button("Next question").click();
  await page.locator(".roundOption").filter({ hasText: "4 days" }).click();
  await button("Next question").click();
  await page.locator(".roundOption").filter({ hasText: "36" }).click();
  await button("Finish round").click();
  await expect(page.locator(".scoreDonut")).toHaveText("2/3");
  for (const width of [1366, 360]) {
    await page.setViewportSize({ width, height: width === 360 ? 800 : 900 });
    if (process.env.SUMMIT)
      await page.screenshot({
        path: process.env.SUMMIT + "/result-" + width + ".png",
      });
  }
  await button("Retry missed").click();
  await page.locator(".roundOption").filter({ hasText: "₹960" }).click();
  await button("Finish round").click();
  await expect(page.locator(".scoreDonut")).toHaveText("1/1");
  await button("Return to path").click();
  await page.reload();
  await expect(page.getByText("2 / 3 correct")).toBeVisible();
  await page.locator(".trackGrid button").nth(2).click();
  await expect(page.getByText("Networking").first()).toBeVisible();
  await button("Start round").click();
  await expect(page.getByText(/A service responds/)).toBeVisible();
});
test("startup simulation and guest issue reporting", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Simulate a company drive", { exact: false }).click();
  await page.getByLabel("Hiring format").selectOption("2");
  await page.getByText("Begin 9-minute drive").click();
  for (let n = 0; n < 3; n++) {
    await page.locator("dialog[open] .roundOption").first().click();
    await page.getByText("Submit section").click();
  }
  const dialog = page.locator("dialog[open]");
  await expect(dialog).toContainText("Startup results");
  await dialog.locator("summary").first().click();
  await dialog.getByText("Report a problem").first().click();
  await page.route("**/quick/report", (r) =>
    r.fulfill({ status: 200, body: "" }),
  );
  await dialog.getByText("Send report").first().click();
  await expect(dialog.getByText("Sent for review")).toBeVisible();
});
