import { test, expect } from "@playwright/test";
test("studio search, spaced review, bookmarks, demo and local match", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const studio = page.locator("#practice");
  const press = (name: string) =>
    studio.getByRole("button", { name, exact: true }).click();
  await press("Try demo");
  await expect(studio.getByText(/Sample dashboard/)).toBeVisible();
  await press("Exit demo");
  await studio.getByLabel("Search PrepPath").fill("DBMS");
  await studio.getByText(/Search practice bank/).click();
  await expect(studio.locator(".phCard small")).toContainText("DBMS");
  await press("Save");
  await page.reload();
  await press("Saved");
  await expect(studio.locator(".phCard small")).toContainText("DBMS");
  await press("Topics");
  await studio.locator(".phOption").first().click();
  await expect(studio.locator(".phFeedback")).toBeVisible();
  await press("Mistakes (1)");
  await studio.locator(".phOption").nth(1).click();
  await expect(studio.getByText("Mistakes (0)")).toBeVisible();
  await expect(studio.locator(".heat i")).toHaveCount(28);
  await studio.locator(".match summary").first().click();
  await studio.getByLabel("Résumé text").fill("Java");
  await studio.getByLabel("Job description text").fill("Java SQL");
  await expect(studio.locator(".match")).toContainText("1 of 2");
  await press("Clear text");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});
test("daily challenge finishes and stays complete after reload", async ({
  page,
}) => {
  await page.goto("/");
  const hub = page.locator("#practice");
  for (let i = 0; i < 5; i++) {
    await hub.locator(".phOption").first().click();
    await hub.locator(".phGo").click();
  }
  await page.reload();
  await expect(hub.getByText("Daily five complete")).toBeVisible();
  await expect(hub.locator(".phRing")).toHaveText("5/5");
});
