import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  use: {
    baseURL: "http://127.0.0.1:5173",
    channel: process.env.CI ? undefined : "chrome",
  },
  webServer: [
    {
      command: "cd ../backend && uv run --locked python -m uvicorn main:app",
      url: "http://127.0.0.1:8000/api/health",
    },
    {
      command: "npm run dev -- --host 127.0.0.1 --strictPort",
      url: "http://127.0.0.1:5173",
    },
  ],
});
