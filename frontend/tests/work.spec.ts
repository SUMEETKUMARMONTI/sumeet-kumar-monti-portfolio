import { test, expect } from "@playwright/test";
test("study workflow across mobile and desktop", async ({ page }) => {
  test.setTimeout(360000);
  const b = (name: string) =>
    page.getByRole("button", { name, exact: true }).first();
  const capture = async (name: string) => {
    for (const width of [360, 1366]) {
      await page.setViewportSize({ width, height: width === 360 ? 800 : 900 });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.mouse.move(width - 1, 1);
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBe(width);
      if (process.env.STUDY_CAPTURES)
        await page.screenshot({
          path: process.env.STUDY_CAPTURES + "/" + name + "-" + width + ".png",
          animations: "disabled",
          fullPage: ["dashboard", "assessment", "mentor", "coding"].includes(
            name,
          ),
        });
    }
  };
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
  await expect(b("Start assessment")).toBeVisible();
  await capture("dashboard");
  await b("Start assessment").click();
  await expect(page.locator(".exam")).toBeVisible();
  await page.keyboard.press("1");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator('[aria-current="step"]')).toHaveText("2");
  await capture("assessment");
  page.on("dialog", (d) => d.accept());
  await b("Submit").click();
  await expect(page.locator(".gapline").first()).toBeVisible();
  await capture("report");
  await b("Dashboard").click();
  await b("Weakness map").click();
  await expect(page.locator(".scoreCells").first()).toBeVisible();
  await capture("weakness");
  await b("Close tool").click();
  await b("Progress").click();
  await expect(page.locator(".heat button")).toHaveCount(84);
  await expect(page.locator('.heat button[data-count="1"]')).toHaveCount(1);
  await expect(page.locator(".recharts-line-dot").first()).toBeVisible();
  await capture("progress");
  await b("Applications").click();
  for (const [stage, title] of [
    ["Interview", "Sample • Java developer"],
    ["Applied", "Sample • Analyst"],
  ]) {
    await page.getByPlaceholder("Company · role").fill(title);
    await page.getByLabel("Application stage").selectOption(stage);
    await page.locator("input[type=date]:visible").fill("2030-01-15");
    await b("Add Application").click();
    await expect(
      page.locator(".columnsChart").getByText(stage, { exact: false }).first(),
    ).toContainText("1");
  }
  await capture("applications");
  await b("Dashboard").click();
  await b("Countdown").click();
  await expect(page.locator(".placement")).toContainText(
    "Sample • Java developer",
  );
  await capture("countdown");
  await b("Close tool").click();
  await b("Applications").click();
  await page.locator(".columnsChart button").nth(2).click();
  await expect(
    page.getByRole("heading", { name: "Sample • Analyst" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Sample • Java developer" }),
  ).toBeVisible();
  await page.getByText("Prepare for this application").click();
  await page.getByText("Interview in 7, 15 or 30 days?").click();
  await b("7-day crash plan").click();
  await capture("job-plan");
  await b("Roadmap").click();
  await expect(page.locator(".path li").first()).toBeVisible();
  await capture("roadmap");
  await page.route(
    "**/api/v1/resources",
    (route) => route.fulfill({ status: 503, body: "Unavailable" }),
    { times: 1 },
  );
  await b("Resources").click();
  const search = page.getByRole("searchbox", { name: "Search resources" });
  await expect(b("Retry loading resources")).toBeVisible();
  await search.fill("no-such-provider");
  await capture("retry");
  await b("Retry loading resources").click();
  await expect(page.getByText(/No resources match/)).toBeVisible();
  await expect(search).toHaveValue("no-such-provider");
  await b("Clear filters").click();
  await expect(search).toHaveValue("");
  await expect(
    page.locator(".filters select").first().locator("option").nth(1),
  ).toBeAttached();
  await page.locator(".filters select").first().selectOption({ index: 1 });
  await capture("resources");
  await b("Interview").click();
  await page.getByLabel("Project or résumé bullet").fill("Attendance tracker");
  await page
    .getByLabel("Your transcript or typed answer")
    .fill("I built an attendance tracker");
  await b("Review transcript").click();
  await expect(page.getByText(/Use only evidence/)).toBeVisible();
  await capture("voice");
  await b("Retry answer").click();
  await b("Open profile").click();
  await b("Enable analytics").click();
  await b("Disable analytics").click();
  await expect(b("Enable analytics")).toBeEnabled();
  await b("AI mentor").click();
  await b("Quiz me on SQL joins").click();
  await expect(page.locator("textarea")).toHaveValue("Quiz me on SQL joins");
  await capture("mentor");
  await b("Practice").click();
  await b("Java / Python lab").click();
  await expect(page.locator(".monaco-editor").first()).toBeVisible({
    timeout: 45000,
  });
  await capture("coding");
});
