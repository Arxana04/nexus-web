import { defineConfig } from "@playwright/test";

// Staging runs read-only checks. Only a disposable restore runs the editor suite.
const staging = process.env.STAGING_URL;
if (staging) {
  const url = new URL(staging);
  if (url.protocol !== "https:" || staging !== url.origin) {
    throw new Error(
      "Use an HTTPS staging origin without a path or trailing slash",
    );
  }
} else {
  const db = new URL(process.env.DATABASE_URL);
  if (
    db.protocol !== "postgresql:" ||
    db.hostname !== "127.0.0.1" ||
    db.search ||
    !/^\/drill_[a-f0-9]{12}$/.test(db.pathname) ||
    process.env.ALLOW_LOCAL_TOKEN !== "1" ||
    !process.env.ADMIN_TOKEN ||
    process.env.GOOGLE_CLIENT_ID ||
    process.env.PGHOSTADDR ||
    process.env.PGSERVICE
  ) {
    throw new Error(
      "Use a local restore drill database and temporary editor token",
    );
  }
}

const baseURL = staging || "https://127.0.0.1:8443";
export default defineConfig({
  testDir: "tests",
  testMatch: staging
    ? "release.check.js"
    : ["release.check.js", "editor.spec.js"],
  workers: 1,
  timeout: 60000,
  use: {
    baseURL,
    channel: process.env.CI ? undefined : "chrome",
    ignoreHTTPSErrors: !staging,
  },
  webServer: staging
    ? undefined
    : {
        command:
          "cd ../backend && python -m uvicorn release:app --port 8443 --ssl-keyfile .venv/local.key --ssl-certfile .venv/local.crt",
        url: baseURL + "/api/health",
        ignoreHTTPSErrors: true,
        timeout: 120000,
      },
});
