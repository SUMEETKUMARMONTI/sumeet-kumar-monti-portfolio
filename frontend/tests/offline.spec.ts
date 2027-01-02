import { test, expect } from "@playwright/test";
test("revision survives loss of network", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  await page.getByText("Reveal answer").click();
  await expect(page.locator("p")).toContainText("NULL");
});
