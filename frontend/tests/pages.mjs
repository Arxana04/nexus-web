import { chromium, expect } from "@playwright/test";

const browser = await chromium.launch({
  channel: process.env.CI ? undefined : "chrome",
});
try {
  const page = await browser.newPage();
  const root = process.env.PAGES_URL ?? "http://127.0.0.1:4173/nexus-web/";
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
  await page.goto(root + "#/contact");
  await expect(
    page.getByRole("heading", { name: "Contact us." }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "+91 78980 40053" }),
  ).toHaveAttribute("href", "tel:+917898040053");
  await expect(
    page.getByRole("link", { name: "+91 86270 83330" }),
  ).toHaveAttribute("href", "tel:+918627083330");
  await expect(page.getByRole("link", { name: "INSTAGRAM" })).toHaveAttribute(
    "href",
    "https://www.instagram.com/nexus_muj/",
  );
  await expect(page.getByRole("link", { name: "LINKEDIN" })).toHaveAttribute(
    "href",
    "https://www.linkedin.com/company/nexus-manipal-jaipur/home/",
  );
  await expect(page.getByRole("link", { name: "OUTLOOK" })).toHaveAttribute(
    "href",
    "mailto:nexus@muj.manipal.edu",
  );
  await expect(page.getByRole("link", { name: "EMAIL" })).toHaveAttribute(
    "href",
    "mailto:manipalnexus@gmail.com",
  );
  const eventsQuestion = page
    .locator(".contact-faq")
    .filter({ hasText: "What kinds of events does Nexus organise?" })
    .locator("summary");
  await eventsQuestion.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByText(
      "Nexus organises a variety of activities, including workshops, technical events, competitions, interactive sessions, team activities and fun community events.",
    ),
  ).toBeVisible();
  const joinQuestion = page.getByText("Can non-engineering students join?");
  await expect(joinQuestion).toBeVisible();
  await expect(page.getByLabel("Domain (optional)")).toBeVisible();
  await page.getByLabel("Full name").focus();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Email")).toBeFocused();
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        "document.documentElement.scrollWidth <= window.innerWidth",
      ),
    ).toBe(true);
    const formColumns = await page
      .locator(".contact-form")
      .evaluate(
        (form) =>
          form.ownerDocument.defaultView
            .getComputedStyle(form)
            .gridTemplateColumns.split(" ").length,
      );
    expect(formColumns).toBe(width === 390 ? 1 : 2);
    await expect(page.getByRole("button", { name: /send message/i })).toHaveCSS(
      "min-height",
      "56px",
    );
  }
  await page.goto(root + "#/admin");
  await expect(page).toHaveURL(root + "#/");
  expect(api).toEqual([]);
} finally {
  await browser.close();
}
