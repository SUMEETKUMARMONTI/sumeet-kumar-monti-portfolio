import { test, expect } from "@playwright/test";
for (const width of [360, 1366]) {
  test("Orbit foundation at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 360 ? 800 : 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    const button = page.getByRole("button", { name: "Change theme" });
    await expect(button).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(button).toBeFocused();
    await expect(button).toHaveCSS("outline-style", "solid");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Email")).toBeFocused();
    await page.getByText("Welcome back").click();
    for (const theme of ["light", "dark"]) {
      if (theme === "dark") await button.click();
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("html")).toHaveCSS("color-scheme", theme);
      await expect(button).toHaveCSS("transition-duration", "0s");
      if (width === 360) {
        const title = await page.locator("h1").boundingBox();
        const graphic = await page.locator(".orbit-art").boundingBox();
        expect(title!.x + title!.width).toBeLessThan(graphic!.x);
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      expect(
        await page.evaluate(
          () =>
            document.fonts.check('700 30px "Manrope Variable"', "Orbit") &&
            document.fonts.check('400 16px "Inter Variable"', "Orbit"),
        ),
      ).toBe(true);
      const contrast = await page.evaluate(() => {
        const vars = getComputedStyle(document.documentElement);
        function luminance(key: string) {
          let hex = vars
            .getPropertyValue("--" + key)
            .trim()
            .slice(1);
          if (hex.length === 3)
            hex = Array.from(hex)
              .map((x) => x + x)
              .join("");
          return [0, 2, 4]
            .map((i) => parseInt(hex.substring(i, i + 2), 16) / 255)
            .map((x) =>
              x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4,
            )
            .reduce((sum, x, i) => sum + x * [0.2126, 0.7152, 0.0722][i], 0);
        }
        return [
          ["bg", "text"],
          ["card", "text"],
          ["card", "dim"],
          ["bg", "dim"],
          ["card", "accent"],
          ["bg", "accent"],
          ["primary", "on-primary"],
          ["primary-hover", "on-primary"],
          ["banner", "banner-copy"],
        ].map((pair) => {
          let [a, b] = pair.map(luminance);
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        });
      });
      expect(Math.min(...contrast)).toBeGreaterThanOrEqual(4.5);
      if (process.env.ORBIT_CAPTURES)
        await page.screenshot({
          path: process.env.ORBIT_CAPTURES + "/" + theme + "-" + width + ".png",
          fullPage: true,
        });
    }
    await page.reload();
    await expect(button).toBeVisible();
    await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  });
}
