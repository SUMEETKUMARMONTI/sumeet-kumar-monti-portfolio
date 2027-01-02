import { defineConfig } from "@playwright/test";
export default defineConfig({
  timeout: 120000,
  expect: { timeout: 20000 },
  use: {
    baseURL: process.env.BASE_URL || "http://localhost:5173",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    viewport: { width: 1440, height: 1024 },
  },
});
