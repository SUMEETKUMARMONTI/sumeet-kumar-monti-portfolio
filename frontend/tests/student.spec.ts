import { test, expect } from "@playwright/test";
test("student can select a role, practise, resume and review", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true }).first();
  await page.goto("/");
  await button("Create a student account").click();
  await page.getByLabel("Name", { exact: true }).fill("Neha");
  await page.getByLabel("Email").fill("neha" + Date.now() + "@example.org");
  await page.getByLabel("Password").fill("ExamplePass12345");
  await button("Register").click();
  await page.getByRole("radio", { name: "Java Developer" }).check();
  await button("Continue").click();
  await page.getByRole("radio", { name: "Service-Based" }).check();
  await button("Continue").click();
  await page.getByRole("radio").first().check();
  await button("Save and view skills").click();
  await expect(page.getByText("Java", { exact: false }).first()).toBeVisible();
  await button("Organizer").click();
  await page
    .getByPlaceholder("Title", { exact: true })
    .fill("Review binary search");
  await page
    .getByPlaceholder("Notes", { exact: true })
    .fill("Trace the midpoint on a sorted array of 16 values.");
  await button("Add Task").click();
  await expect(page.getByText("Review binary search")).toBeVisible();
  await button("Dashboard").click();
  await expect(page.locator(".orbit-art")).toBeVisible();
  await page.screenshot({ path: "test-results/dashboard.png" });
  await button("DSA 5 MCQs").click();
  await expect(button("Save & exit")).toBeVisible();
  await page.locator(".quick").first().click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.reload();
  await button("Resume MCQ").click();
  await expect(page.locator(".quick.active")).toHaveCount(1);
  await page.screenshot({ path: "test-results/quiz.png" });
  page.on("dialog", (d) => d.accept());
  await button("Submit").click();
  await expect(page.getByText("Answer review")).toBeVisible();
  await button("Dashboard").click();
  await button("Review early").click();
  await expect(page.locator(".recallBox .solution")).toHaveCount(0);
  await button("Show answer").click();
  await expect(page.locator(".recallBox .solution")).toBeVisible();
  if (process.env.SUMMIT)
    await page.screenshot({ path: process.env.SUMMIT + "/recall.png" });
  const savedReview = page.waitForResponse(
    (r) => r.url().includes("/entries/") && r.request().method() === "PUT",
  );
  await button("3 days").click();
  expect((await savedReview).ok()).toBe(true);
  await button("Close review").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "test-results/mobile.png" });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  expect(errors).toEqual([]);
});
