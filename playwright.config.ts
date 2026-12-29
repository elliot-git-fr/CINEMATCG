import { defineConfig } from "@playwright/test";
const baseURL = process.env.STUDIO_URL || "http://127.0.0.1:3210";
export default defineConfig({
  timeout: 180000,
  workers: 2,
  use: {
    baseURL,
    ignoreHTTPSErrors: !!process.env.TEST_PROXY,
    reducedMotion: "reduce",
    hasTouch: true,
  },
  webServer: process.env.STUDIO_URL
    ? undefined
    : {
        env: { TMDB_API_TOKEN: "" },
        command: "npm run start -- -p 3210",
        url: baseURL + "/studio",
      },
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        launchOptions: { executablePath: process.env.CHROMIUM },
      },
    },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
});
