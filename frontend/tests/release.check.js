import { test, expect } from "@playwright/test";

test("same-origin API, admin configuration and HTTPS", async ({
  request,
  baseURL,
}) => {
  if (process.env.STAGING_URL) {
    const redirect = await request.get(
      baseURL.replace("https:", "http:") + "/events",
      { maxRedirects: 0 },
    );
    expect([301, 302, 307, 308]).toContain(redirect.status());
    expect(redirect.headers().location).toBe(baseURL + "/events");
  }
  const health = await request.get("/api/health");
  expect(await health.json()).toEqual({ status: "ok" });
  const config = await (await request.get("/api/admin/config")).json();
  expect(config.local).toBe(!process.env.STAGING_URL);
  if (process.env.STAGING_URL) {
    if (process.env.EDITOR_READ_ONLY === "1") {
      expect(config.read_only).toBe(true);
      expect(config.client_id).toBeNull();
    } else expect(config.client_id).toBeTruthy();
  }
  for (const path of ["/api/admin/members", "/api/admin/activity"]) {
    expect((await request.get(path)).status()).toBe(401);
  }
  for (const path of ["/api/unknown", "/assets/missing.js"]) {
    expect((await request.get(path)).status()).toBe(404);
  }
});

for (const slug of [
  "home",
  "about",
  "events",
  "projects",
  "team",
  "contact",
  "admin",
]) {
  test(
    "direct navigation and live API for " + slug,
    async ({ page, baseURL }) => {
      const api = slug === "admin" ? "/api/admin/config" : "/api/pages/" + slug;
      const path = slug === "home" ? "/" : "/" + slug;
      const [response, document] = await Promise.all([
        page.waitForResponse((r) => r.url() === baseURL + api && r.ok()),
        page.goto(path),
      ]);
      expect(document.status()).toBe(200);
      await expect(page).toHaveURL(baseURL + path);
      await expect(page.locator("h1")).toBeVisible();
      if (slug !== "admin") expect((await response.json()).title).toBeTruthy();
    },
  );
}

test("legacy missions URL redirects to projects", async ({ page, baseURL }) => {
  await page.goto("/missions");
  await expect(page).toHaveURL(baseURL + "/projects");
});

test("republishing the original Events page reverses a local edit", async ({
  request,
  page,
}) => {
  test.skip(!!process.env.STAGING_URL, "Never write to hosted staging");
  const url = "/api/pages/events";
  const headers = { Authorization: "Bearer " + process.env.ADMIN_TOKEN };
  const read = async () =>
    (await request.get("/api/admin/pages/events", { headers })).json();
  const original = await read();
  const title = "Restore check " + original.version;
  const edit = await request.put(url, {
    headers,
    data: { ...original, title },
  });
  expect(edit.ok()).toBeTruthy();
  const saved = await edit.json();
  try {
    await page.goto("/events");
    await expect(page.locator("h1")).toContainText(title);
    const stale = await request.put(url, { headers, data: original });
    expect(stale.status()).toBe(409);
  } finally {
    const rollback = await request.put(url, {
      headers,
      data: { ...original, version: saved.version },
    });
    expect(rollback.ok()).toBeTruthy();
  }
  expect(await read()).toEqual({
    ...original,
    version: original.version + 2,
  });
  await page.reload();
  await expect(page.locator("h1")).toContainText(original.title);
});
