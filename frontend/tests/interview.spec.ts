import { test, expect } from "@playwright/test";
test("résumé tags, consent, feedback, retry and local recovery", async ({
  page,
}) => {
  page.setDefaultTimeout(15000);
  const turns: Record<string, unknown>[] = [];
  let offline = false;
  await page.setViewportSize({ width: 360, height: 800 });
  await page.route("**/interview-test", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: `<!DOCTYPE html><meta name="viewport" content="width=device-width"><div id="root"></div>
 <script type="module" src="/tests/interview.fixture.tsx"></script>`,
    }),
  );
  await page.route("**/api/v1/interviews", (r) =>
    r.fulfill({
      json: [
        {
          skill: "HR Interview",
          prompt: "How did you learn?",
          explanation: "Explain one decision.",
        },
      ],
    }),
  );
  await page.route("**/api/v1/ai/interview/report", (r) =>
    r.fulfill({ status: 200, body: "" }),
  );
  await page.route("**/api/v1/ai/interview", (r) => {
    const data = r.request().postDataJSON();
    turns.push(data);
    return offline
      ? r.fulfill({ status: 503, json: { error: "AI unavailable" } })
      : r.fulfill({
          json: {
            structureScore: data.answer ? 50 : null,
            signals: ["Action", "Evidence"],
            response: {
              feedback: "Add context.",
              betterAnswer: "I tested the API.",
              followUp: data.answer
                ? "How did you verify it?"
                : "What did you build using Java?",
            },
          },
        });
  });
  await page.addInitScript(() => {
    Object.assign(window, {
      SpeechRecognition: class {
        onresult!: Function;
        onend!: Function;
        start() {
          this.onresult({ results: [[{ transcript: "spoken response" }]] });
          this.onend();
        }
      },
    });
  });
  await page.goto("/interview-test");
  const b = (name: string) => page.getByRole("button", { name, exact: true });
  await page
    .getByLabel("Résumé skills and projects")
    .fill(
      "Asha Kumari\nPhone 1234567890\nabc@example.org\nAddress: Central Street\nJava Spring Boot SQL",
    );
  await expect(b("Generate résumé question")).toBeDisabled();
  await page.getByRole("checkbox").check();
  await b("Generate résumé question").click();
  await expect(page.getByText("What did you build using Java?")).toBeVisible();
  expect(turns[0]).toEqual({
    tags: ["Java", "Spring Boot", "SQL"],
    mode: "HR",
    question: "",
    answer: "",
    previous: "",
    consent: true,
  });
  await b("Dictate answer").click();
  await expect(page.getByLabel("Your response")).toHaveValue("spoken response");
  await page.getByLabel("Your response").fill("I built and tested an API.");
  await b("Get feedback & follow-up").click();
  await expect(page.getByText(/50\/100/)).toBeVisible();
  await b("Report AI feedback").click();
  await expect(b("Reported")).toBeVisible();
  await b("Retry this answer").click();
  await page
    .getByLabel("Your response")
    .fill("I designed and tested an API for a team.");
  await b("Compare my retry").click();
  await b("Answer follow-up").click();
  expect(turns[2].previous).toBe("I built and tested an API.");
  await expect(
    page.getByRole("heading", { name: "How did you verify it?" }),
  ).toBeVisible();
  offline = true;
  await page.getByLabel("Your response").fill("Unit tests.");
  await b("Get feedback & follow-up").click();
  await expect(page.getByText(/Local review guide/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});
