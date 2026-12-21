import { test, expect } from "@playwright/test";

test("six public pages and legacy redirect", async ({ page }) => {
  for (const slug of ["", "about", "projects", "team", "events", "contact"]) {
    await page.goto("/" + slug);
    await expect(page.locator("h1")).toBeVisible();
  }
  await page.goto("/missions");
  await expect(page).toHaveURL(/\/projects$/);
});

for (const section of ["Team", "Events", "Projects"]) {
  test("publish, replace and remove photos on " + section, async ({ page }) => {
    test.skip(!process.env.ADMIN_TOKEN, "Use a disposable migrated database");
    const slug = section.toLowerCase();
    await page.goto("/admin");
    await page.getByRole("button", { name: section }).click();
    await expect(page.locator("legend")).toContainText(section);
    const add = page.getByText("+ Add entry");
    await add.click();
    const row = page.locator(".entry").last();
    await row.locator("input[type=file]").setInputFiles({
      name: "test.png",
      mimeType: "image/png",
      buffer: await add.screenshot(),
    });
    await expect(row.locator("img")).toBeVisible();
    await row.getByLabel("Name or caption").fill("Test entry");
    await page.getByLabel("Editor token").fill(process.env.ADMIN_TOKEN);
    const visitor = await page.context().newPage();
    async function publish() {
      await page.getByText("Publish changes").click();
      await expect(page.getByRole("status")).toHaveText(
        "Published to " + section + ".",
      );
      await visitor.goto("/" + slug);
      await expect(visitor.locator("h1")).toBeVisible();
    }
    await publish();
    const image = visitor
      .locator("li")
      .filter({ hasText: "Test entry" })
      .locator("img");
    await expect(image).toHaveJSProperty("complete", true);
    await expect
      .poll(() => image.evaluate((el) => el.naturalWidth))
      .toBeGreaterThan(0);
    const before = await image.getAttribute("src");
    await row.locator("input[type=file]").setInputFiles({
      name: "second.png",
      mimeType: "image/png",
      buffer: await page.locator("legend").screenshot(),
    });
    await expect(row.locator("img")).toHaveAttribute("src", /^data:/);
    await publish();
    await expect(image).toHaveAttribute("src", /api\/images/);
    expect(await image.getAttribute("src")).not.toEqual(before);
    await row.getByText("Remove image").click();
    await publish();
    await expect(visitor.getByText("Test entry")).toBeVisible();
    await expect(image).toHaveCount(0);
    await row.getByText("Delete entry").click();
    await publish();
    await expect(visitor.getByText("Test entry")).toHaveCount(0);
  });
}

test("paused editor explains why editing is unavailable", async ({ page }) => {
  await page.route("**/api/admin/config", (route) =>
    route.fulfill({ json: { local: false, client_id: null, read_only: true } }),
  );
  await page.goto("/admin");
  await expect(page.getByRole("alert")).toContainText(
    "Editing is temporarily paused",
  );
  await expect(page.getByLabel("Editor token")).toHaveCount(0);
  await expect(page.getByText("Publish changes")).toHaveCount(0);
});

test("Google owner manages access and signs out", async ({ page }) => {
  let members = [];
  await page.route("https://accounts.google.com/gsi/client", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `
 window.google={accounts:{id:{
 initialize(options){this.callback=options.callback},
 renderButton(el){el.innerHTML='<button>Sign in with Google</button>';el.firstChild.onclick=()=>this.callback({credential:'test'})},
 disableAutoSelect(){}
 }}};
 `,
    }),
  );
  await page.route("**/api/admin/*", async (route) => {
    const req = route.request();
    const path = req.url().split("/").pop();
    if (path === "config")
      return route.fulfill({ json: { client_id: "test" } });
    if (path === "login")
      return route.fulfill({
        json: {
          token: "session",
          email: "owner@gmail.com",
          role: "super_admin",
        },
      });
    expect(req.headers().authorization).toBe("Bearer session");
    if (path === "activity")
      return route.fulfill({
        json: [
          {
            id: 1,
            actor: "owner@gmail.com",
            action: "Signed in",
            target: "Google",
            at: new Date().toISOString(),
          },
        ],
      });
    if (req.method() === "PUT") {
      const member = req.postDataJSON();
      members = member.role === "remove" ? [] : [member];
    }
    return route.fulfill({ json: members });
  });
  await page.goto("/admin");
  await page.route(
    "**/api/admin/login",
    (route) => route.fulfill({ status: 429, headers: { "Retry-After": "17" } }),
    { times: 1 },
  );
  await page.getByText("Sign in with Google").click();
  await expect(page.getByRole("alert")).toContainText(
    "Try again in 17 seconds",
  );
  await page.getByText("Sign in with Google").click();
  await page.getByText("Access & logs").click();
  await page.getByLabel("Google email").fill("team@gmail.com");
  await page.getByRole("combobox").selectOption("editor");
  await page.getByRole("checkbox", { name: "Events" }).check();
  await page.getByText("Save access").click();
  await expect(page.locator("article").first()).toContainText("editor events");
  await page.getByText("Edit role").click();
  await page.getByRole("combobox").selectOption("viewer");
  await page.getByText("Save access").click();
  await expect(page.locator("article").first()).toContainText("viewer");
  page.once("dialog", (d) => d.accept());
  await page.getByText("Remove", { exact: true }).click();
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.locator("article")).toContainText("Signed in");
  await page.getByText("Sign out", { exact: true }).click();
  await expect(page.getByText("Sign in with Google")).toBeVisible();
});
