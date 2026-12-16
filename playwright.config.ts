import { defineConfig } from "@playwright/test";

const screens = [
  [320, 568],
  [390, 844],
  [480, 800],
  [481, 800],
  [720, 1024],
  [721, 1024],
  [850, 390],
  [851, 390],
  [1024, 768],
  [1366, 768],
  [1920, 1080],
];

export default defineConfig({
  testDir: "./e2e",
  workers: 3,
  use: {
    baseURL: "https://example.com",
    colorScheme: "light",
    screenshot: "only-on-failure",
    actionTimeout: 5000,
  },
  projects: screens.map(([width, height]) => ({
    name: width + "x" + height,
    use: { viewport: { width, height } },
  })),
});
