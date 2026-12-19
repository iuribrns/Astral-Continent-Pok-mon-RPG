import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

const baseURL = "http://127.0.0.1:4185";
const executablePath =
  process.env.CHROMIUM_PATH ||
  (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);

export default defineConfig({
  testDir: "./tests",
  use: { baseURL, actionTimeout: 5500, launchOptions: { executablePath } },
  projects: [
    { name: "tablet", use: { viewport: { width: 768, height: 960 } } },
    {
      name: "compacto",
      use: {
        viewport: { width: 360, height: 800 },
        isMobile: true,
        hasTouch: true,
      },
    },
    { name: "computador", use: { viewport: { width: 1440, height: 900 } } },
    {
      name: "celular",
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: "reduce",
      },
    },
  ],
  webServer: {
    command:
      "npm run preview -- --host 127.0.0.1 --port 4185 --strictPort --bypass-lock",
    url: baseURL,
    gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
  },
});
