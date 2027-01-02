import { test, expect } from "@playwright/test";
test("review, incremental hints, language and private matching", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 790 });
  await page.route("**/help-test", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<meta name="viewport" content="width=device-width"><div id="root"></div><script type="module" src="/tests/help.fixture.tsx"></script>',
    }),
  );
  const calls: any[] = [];
  await page.route("**/api/v1/ai/*", (r) => {
    calls.push(r.request().postDataJSON());
    const plan = { first: "Idea", second: "Example", third: "Check" };
    return r.fulfill({
      json: { ...plan, matched: ["Java"], missing: ["SQL"], plan },
    });
  });
  page.on("dialog", (d) => d.accept());
  await page.goto("/help-test");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Review submitted code");
  await expect(page.getByText("Complexity")).toBeVisible();
  await expect(page.getByText("Saved answer")).toBeHidden();
  for (let i = 1; i <= 3; i++) await click("Hint " + i + " of 3");
  await expect(page.getByText("3. Check")).toBeVisible();
  await page.getByText("Show saved solution").click();
  await page.getByLabel("Explanation language").selectOption("Hinglish");
  await click("Explain simply");
  await expect(page.getByText("AI-generated · Hinglish")).toBeVisible();
  expect(calls[2].language).toBe("Hinglish");
  await page.getByLabel("Résumé text").fill("Asha 9876543210 Java");
  await page.getByLabel("Job description").fill("contact@example.com Java SQL");
  await click("Analyze with AI");
  await expect(page.getByText(/Missing · SQL/)).toBeVisible();
  expect(calls[3]).toEqual({
    resume: ["Java"],
    job: ["Java", "SQL"],
    consent: true,
  });
});
test("mentor renders streamed frames", async ({ page }) => {
  await page.route("**/help-test*", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<div id="root"></div><script type="module" src="/tests/help.fixture.tsx"></script>',
    }),
  );
  await page.route("**/ai/mentor/stream", (r) =>
    r.fulfill({
      contentType: "application/x-ndjson",
      body: '{"delta":"Try "}\n{"delta":"left joins"}\n{"done":true}\n',
    }),
  );
  await page.goto("/help-test?mentor");
  await page.getByText("Quiz me on SQL joins").click();
  await page.getByRole("button", { name: "Ask mentor" }).click();
  await expect(page.getByText("Try left joins")).toBeVisible();
});
