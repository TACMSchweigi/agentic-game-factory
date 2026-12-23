import { availableParallelism } from "node:os";
import { defineConfig } from "@playwright/test";
import { launchOptions } from "./tests/chrome";

// On headless Linux the browsers compete for graphics resources. CPU-based
// defaults can drop frames in the 1080p game.
const linuxWorkers = Math.min(4, Math.max(1, Math.floor(availableParallelism() / 2)));

export default defineConfig({
  forbidOnly: true,
  workers: process.platform === "linux" ? linuxWorkers : undefined,
  testDir: ".",
  testMatch: "{tests,examples}/**/*.spec.ts",
  reporter: "list",
  use: { headless: true, launchOptions },
  webServer: {
    command: "bun --no-env-file scripts/preview.mjs",
    wait: { stdout: /Preview listening on (?<PLAYWRIGHT_TEST_BASE_URL>http:\/\/127\.0\.0\.1:\d+)/ },
    gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
  },
});
