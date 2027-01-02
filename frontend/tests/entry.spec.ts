import { test, expect } from "@playwright/test";
test("interactive sample, guided setup and navigation", async ({ page }) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const capture = async (name: string) => {
    for (const width of [1366, 360]) {
      await page.setViewportSize({ width, height: width === 360 ? 800 : 900 });
      await page.mouse.move(width - 1, 1);
      await page.evaluate(() => window.scrollTo(0, 0));
      for (const theme of ["light", "dark"]) {
        await page.evaluate(() => document.fonts.ready);
        await expect(page.locator("html")).toHaveCSS("color-scheme", theme);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBe(width);
        const save = async (id: string) => {
          if (process.env.ORBIT_CAPTURES)
            await page.screenshot({
              path:
                process.env.ORBIT_CAPTURES +
                "/" +
                id +
                "-" +
                theme +
                "-" +
                width +
                ".png",
              fullPage: id !== "menu" && id !== "navigation",
              animations: "disabled",
            });
        };
        await save(name);
        if (width === 360 && name === "navigation") {
          await button("More").click();
          await expect(page.getByRole("dialog")).toBeVisible();
          await save("menu");
          await page.keyboard.press("Escape");
          await expect(button("More")).toBeFocused();
        }
        await button("Change theme").click();
      }
    }
  };
  await page.goto("/");
  await expect(button("Practice")).toBeVisible();
  await capture("landing");
  await button("Practice").click();
  await button("LEFT JOIN").click();
  await expect(page.getByText(/^Correct/)).toBeVisible();
  await button("Review").click();
  await button("Create a student account").click();
  await page.getByLabel("Name", { exact: true }).fill("Anika");
  await page.getByLabel("Email").fill("anika" + Date.now() + "@example.org");
  await page.getByLabel("Password").fill("ExamplePass12345");
  await button("Register").click();
  const role = page.getByRole("radio", { name: "Java Developer" });
  await role.check();
  await capture("setup");
  await button("Continue").click();
  await button("Back").click();
  await expect(role).toBeChecked();
  await button("Continue").click();
  await page.getByRole("radio", { name: "Service-Based" }).check();
  await button("Continue").click();
  await page.getByRole("radio").first().check();
  await button("Save and view skills").click();
  await button("Home").click();
  await expect(page.locator(".orbit-art")).toBeVisible();
  await capture("navigation");
  await button("More").click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Organizer" })
    .click();
  await expect(button("Add Task")).toBeVisible();
});
