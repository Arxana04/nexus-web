import { chromium, expect } from "@playwright/test";

const browser = await chromium.launch({
  channel: process.env.CI ? undefined : "chrome",
});
try {
  const page = await browser.newPage();
  const root = "http://127.0.0.1:4173/nexus-web/";
  const api = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname.includes("/api/")) api.push(r.url());
  });
  for (const slug of ["", "about", "team", "events", "projects", "contact"]) {
    await page.goto(root + "#/" + slug);
    await page.reload();
    await expect(page.locator("nav a.active")).toHaveAttribute(
      "href",
      "#/" + slug,
    );
    await expect(page.locator("h1")).toBeVisible();
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.screenshot({
        path: `test-results/pages/${slug || "home"}-${width}.png`,
        fullPage: true,
      });
    }
  }
  await page.goto(root + "#/admin");
  await expect(page).toHaveURL(root + "#/");
  expect(api).toEqual([]);
} finally {
  await browser.close();
}
