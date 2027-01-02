import { test, expect, type Page } from "@playwright/test";
import { daily } from "../src/daily";
import { eligibility, balance } from "../src/decisions";
import { communication } from "../src/voice";
test("criteria respect boundaries and missing data", () => {
  expect(
    eligibility(["60", "55", "", "1", "2026"], ["60", "60", "70", "0", "2026"]),
  ).toEqual(["Meets", "Gap", "Missing", "Gap", "Meets"]);
  expect(balance([400000, 25000, 12000, 5000, 12, 10000])).toEqual(151000);
  expect(communication("Hello").tips.length).toBeGreaterThan(1);
});
test("final day prioritises rehearsal", () => {
  const job = {
    id: 1,
    kind: "Application",
    title: "React trainee",
    body: "",
    stage: "Interview",
    due: "2026-01-02",
    done: false,
  };
  expect(
    daily("2026-01-01", 20, "SDE", [job], undefined, [], []).map(
      (t) => t.title,
    ),
  ).toEqual(["Projects", "HR interview"]);
});
async function signup(page: Page) {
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
  return b;
}
test("placement toolkit student journey", async ({ page }) => {
  const b = await signup(page);
  const close = () => b("Close tool").click();
  async function capture(name: string) {
    for (const width of [360, 1366]) {
      await page.setViewportSize({ width, height: width === 360 ? 800 : 900 });
      const dialog = page.locator("dialog.placement");
      expect(
        await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBeTruthy();
      if (process.env.STUDY_CAPTURES)
        await page.screenshot({
          path: process.env.STUDY_CAPTURES + "/" + name + "-" + width + ".png",
        });
    }
  }
  await b("Eligibility").click();
  await page.getByLabel("Degree % mine").fill("72");
  await page.getByLabel("Degree % rule").fill("70");
  await b("Check eligibility").click();
  await expect(page.getByText(/You meet the entered/)).toBeVisible();
  await capture("eligibility");
  await close();
  await b("Compare offers").click();
  const fields = page.locator(".placement input");

  for (let i = 0; i < 12; i++)
    await fields
      .nth(i)
      .fill(
        String(
          [400000, 350000, 28000, 25000, 14000, 9000, 5000, 0, 12, 0, 25000, 0][
            i
          ],
        ),
      );
  await page.locator(".placement button.primary").click();
  await expect(page.getByText(/Offer B leaves/)).toBeVisible();
  await close();
  await b("Communication").click();
  await page.getByLabel("Your transcript or typed answer").fill("Hello");
  await b("Review transcript").click();
  await expect(page.getByText(/Add an example/)).toBeVisible();
  await close();
  await b("Project viva").click();
  await page.getByLabel("Project or résumé bullet").fill("Library");
  await b("Next interview question").click();
  await expect(page.getByText(/reject for Library/)).toBeVisible();
  await close();
  await b("Full simulation").click();
  await b("Start simulation").click();
  await capture("simulation");
  for (let i = 0; i < 4; i++) {
    if (i) await page.getByLabel("Round response").fill("Practice answer");
    await b("Review round").click();
    if (i) await page.locator(".criterion input").first().check();
    await page.locator(".placement button.primary").last().click();
  }
  await expect(page.getByText("Round review")).toBeVisible();
  await capture("rounds");
  await close();
  await b("Weakness map").click();
  await expect(page.getByText(/After a retest/)).toBeVisible();
  await close();
  await b("Countdown").click();
  await b("Open applications").click();
  await expect(b("Add Application")).toBeVisible();
});
test("two accounts exchange a peer question", async ({ page, browser }) => {
  const other = await browser.newPage();
  try {
    const a = await signup(page),
      b = await signup(other);
    await a("Peer interview").click();
    await a("Create room").click();
    await expect(page.getByText("Waiting for your partner")).toBeVisible();
    await b("Peer interview").click();
    await other
      .getByLabel("Room code")
      .fill(await page.getByLabel("Room code").inputValue());
    await b("Join or resume").click();
    await page.getByLabel("Interview message").fill("What did you test?");
    await a("Send question").click();
    await expect(other.getByText(/What did you test/)).toBeVisible();
    await other.getByLabel("Interview message").fill("Boundary cases");
    await b("Send answer").click();
    await expect(page.getByText(/Boundary cases/)).toBeVisible();
    page.once("dialog", (d) => d.accept());
    await a("Delete room").click();
    await expect(a("Create room")).toBeEnabled();
  } finally {
    await other.close();
  }
});
