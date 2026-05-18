import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: "/tmp/playwright-results",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 1,
  reporter: [["list"], ["html", { open: "never", outputFolder: "/tmp/playwright-report" }]],

  // Start Metro then the COOP/COEP proxy so crossOriginIsolated = true for expo-sqlite
  webServer: [
    {
      command: "npx expo start --web --port 8081",
      url: "http://localhost:8081",
      timeout: 120_000,
      reuseExistingServer: true,
    },
    {
      command: "node scripts/dev-proxy.js",
      url: "http://localhost:8082",
      timeout: 15_000,
      reuseExistingServer: true,
    },
  ],

  use: {
    baseURL: "http://localhost:8082",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    bypassCSP: true,
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
