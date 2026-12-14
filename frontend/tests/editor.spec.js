import { test, expect } from "@playwright/test";

test("six public pages and legacy redirect", async ({ page }) => {
  for (const slug of ["", "about", "projects", "team", "events", "contact"]) {
    await page.goto("/" + slug);
    await expect(page.locator("h1")).toBeVisible();
  }
  await page.goto("/missions");
  await expect(page).toHaveURL(/\/projects$/);
});

test("edit and restore event entries", async ({ page }) => {
  test.skip(
    !process.env.ADMIN_TOKEN,
    "Set ADMIN_TOKEN for a disposable test database",
  );
  await page.goto("/admin");
  await page.getByRole("button", { name: "Events" }).click();
  await expect(page.locator("legend")).toContainText("Events");
  const entries = page.getByLabel("Entries");
  const original = await entries.inputValue();
  await page.getByLabel("Editor token").fill(process.env.ADMIN_TOKEN);
  const publish = async (value) => {
    await entries.fill(value);
    await page.getByText("Publish changes").click();
    await expect(page.getByRole("status")).toHaveText("Published to Events.");
  };
  await publish("Test workshop");
  const visitor = await page.context().newPage();
  await visitor.goto("/events");
  await expect(visitor.getByText("Test workshop")).toBeVisible();
  await publish(original);
  await visitor.reload();
  await expect(visitor.locator("h1")).toBeVisible();
  await expect(visitor.getByText("Test workshop")).toHaveCount(0);
});
