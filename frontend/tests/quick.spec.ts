import { test, expect } from "@playwright/test";
test("free diagnostic survives reload and offers targeted practice and explicit saving", async ({
  page,
}) => {
  test.setTimeout(180000);
  const b = (name: string) => page.getByRole("button", { name, exact: true });
  const shot = async (name: string) => {
    for (const width of [1366, 360]) {
      await page.setViewportSize({ width, height: width === 360 ? 800 : 900 });
      await page.evaluate(() => document.fonts.ready);
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBe(width);
      expect(
        await page
          .locator(".checkBox")
          .evaluate((e) => e.scrollWidth <= e.clientWidth),
      ).toBe(true);
      if (process.env.QUICK)
        await page.screenshot({
          path: process.env.QUICK + "/" + name + width + ".png",
        });
    }
  };
  await page.goto("/");
  await b("Free 10-minute check").click();
  await shot("setup");
  await b("Start free check").click();
  const options = page.locator(".checkBox .roundOption");
  await options.nth(0).click();
  await shot("question");
  await b("Next").click();
  await page.reload();
  await b("Resume Quick Check").click();
  await expect(page.locator(".checkBox")).toContainText("2 of 10");
  for (const [i, answer] of [0, 0, 0, 0, 2, 0, 0, 0, 2].entries()) {
    await options.nth(answer).click();
    await b(i === 8 ? "See results" : "Next").click();
  }
  await expect(page.locator(".qscore b").first()).toHaveText("60%");
  await expect(page.locator(".gapPractice")).toHaveCount(3);
  await expect(page.locator(".gapPractice").first()).toContainText("Reasoning");
  await shot("result");
  await page.getByText("Check your reasoning", { exact: true }).first().click();
  await expect(page.locator(".gapPractice").first()).toContainText(
    "required condition",
  );
  await b("Create account to save").click();
  await page.getByLabel("Name", { exact: true }).fill("Riya");
  await page.getByLabel("Email").fill("quick" + Date.now() + "@example.org");
  await page.getByLabel("Password").fill("ExamplePass12345");
  await b("Register").click();
  await b("Save my result").click();
  await expect(page.getByText("Saved Quick Check · SDE")).toBeVisible();
  await page.reload();
  await page.getByText("Saved Quick Check · SDE").click();
  await expect(page.locator(".qscore b").first()).toHaveText("60%");
});
test("timeout with no responses gives no invented weaknesses", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/");
  await page.getByText("Free 10-minute check").click();
  await page.getByLabel("Company type").selectOption("Startup");
  await page.getByLabel("Target role").selectOption("Python Developer");
  await page.getByText("Start free check").click();
  await expect(page.locator(".roundOption").first()).toBeVisible();
  await page.clock.fastForward(601000);
  await expect(page.getByText(/Too few answers/)).toBeVisible();
  await expect(page.locator(".gapPractice")).toHaveCount(0);
});
