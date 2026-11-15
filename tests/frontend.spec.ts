import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("catalogue search, filters, keyboard navigation and baseline detail", async ({
  page,
}) => {
  await page.goto("/tools");
  await expect(
    page.getByRole("link", { name: "Open Angle Lab tool profile" }),
  ).toBeVisible();
  await page
    .getByRole("combobox", { name: "Category", exact: true })
    .selectOption("Literacy");
  await expect(page.locator(".tool-card")).toHaveCount(1);
  await page
    .getByRole("combobox", { name: "AI use", exact: true })
    .selectOption("No AI");
  await expect(
    page.getByRole("heading", { name: "No matching tools" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Reset search" }).click();
  await page.getByRole("searchbox").fill("Angle");
  await page.getByRole("searchbox").press("Enter");
  const link = page.getByRole("link", { name: "Open Angle Lab tool profile" });
  await expect(page.locator(".tool-card")).toHaveCount(1);
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Pilot first" }),
  ).toBeVisible();
  await page.getByText("Learner data handling", { exact: true }).click();
  await expect(
    page.getByText("Example record S1", { exact: true }),
  ).toBeVisible();
});
test("a new submission stays unlisted, reviewer revisions persist, publication omits classroom context", async ({
  page,
}) => {
  await page.goto("/submit");
  await page.getByRole("button", { name: "Continue as demo teacher" }).click();
  await page.getByLabel("Tool name").fill("Demo Science");
  await page.getByLabel("Public homepage URL").fill("https://example.org/demo");
  await page
    .getByRole("combobox", { name: "Category", exact: true })
    .selectOption("Science");
  await page.getByLabel("AI use").selectOption("No");
  await page.getByLabel("Age group").selectOption("12–14");
  await page.getByLabel("Subject", { exact: true }).fill("Physics");
  await page
    .getByLabel("Intended classroom use")
    .fill("Check torque with class A.");
  await page.getByRole("button", { name: "Start evaluation" }).click();
  await expect(
    page.getByRole("heading", { name: "Hold for more evidence" }),
  ).toBeVisible();
  const report = page.url();
  await expect(
    page.getByText("Catalogue submission: Pending.", { exact: true }),
  ).toBeVisible();
  await page.goto("/tools");
  await expect(
    page.getByRole("link", { name: "Open Demo Science tool profile" }),
  ).toHaveCount(0);
  await page.request.post("/api/session/login", {
    data: { account: "teacher2", demo: true },
  });
  expect(
    (
      await page.request.get(
        report.replace("/evaluations/", "/api/evaluations/"),
      )
    ).status(),
  ).toBe(404);
  expect((await page.request.get(report)).status()).toBe(404);
  await page.request.post("/api/session/login", {
    data: { account: "reviewer", demo: true },
  });
  await page.goto("/review?report=" + report.split("/").at(-1));
  await page
    .getByRole("combobox", { name: "Criterion", exact: true })
    .selectOption("U3");
  await page.getByLabel("Test context").fill("Demo teacher walkthrough");
  await page
    .getByLabel("Observed behaviour")
    .fill("Completed the sample task and found the exit.");
  await page.getByLabel("Reference or test notes").fill("Example note A");
  await page
    .getByRole("combobox", { name: "Rating", exact: true })
    .selectOption("2");
  await page.getByRole("button", { name: "Save revision" }).click();
  await expect(page.getByRole("status")).toHaveText("Revision 2 saved.");
  await page.getByRole("link", { name: "View report", exact: true }).click();
  await page.getByText("Teacher task walkthrough", { exact: true }).click();
  await expect(page.getByText("Example note A", { exact: true })).toBeVisible();
  await page.getByText(/Review history · revision/).click();
  await page.getByRole("button", { name: /Revision 1/ }).click();
  await expect(page.getByText("Example note A", { exact: true })).toHaveCount(
    0,
  );
  await page.request.post("/api/session/login", {
    data: { account: "moderator", demo: true },
  });
  await page.goto("/moderation");
  await page.getByLabel("Decision reason").fill("Demo identity confirmed.");
  await page.getByRole("button", { name: "Approve listing" }).click();
  await page.getByRole("link", { name: "View catalogue listing" }).click();
  await expect(page.getByText(/Public baseline pending/)).toBeVisible();
  await expect(page.getByText("Check torque with class A.")).toHaveCount(0);
  await page.request.post("/api/session/login", {
    data: { account: "teacher", demo: true },
  });
  await page.goto(report);
  await expect(
    page.getByText("Check torque with class A.", { exact: true }),
  ).toBeVisible();
});
test("mobile catalogue is accessible and its navigation opens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/tools");
  await expect(
    page.getByRole("heading", { name: "Tool catalogue" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
  expect(
    (await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id),
  ).toEqual([]);
  await page.getByRole("button", { name: "Open menu" }).click();
  await page
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: "Account" })
    .click();
  await expect(page.getByRole("heading", { name: "Account" })).toBeVisible();
});

test("a tailored request preserves the sample baseline and reloads in the same tab", async ({
  page,
}) => {
  await page.goto("/tools/angle-lab");
  await page.getByRole("link", { name: "Evaluate for my class" }).click();
  await page.getByRole("button", { name: "Continue as demo teacher" }).click();
  await page.getByRole("combobox", { name: "Age group" }).selectOption("15–18");
  await page.getByLabel("Subject", { exact: true }).fill("Design");
  await page
    .getByLabel("Intended classroom use")
    .fill("Compare two roof angles.");
  await page.getByRole("button", { name: "Start evaluation" }).click();
  await expect(
    page.getByRole("heading", { name: "Hold for more evidence" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Compare two roof angles.", { exact: true }),
  ).toBeVisible();
  const violations = (await new AxeBuilder({ page }).analyze()).violations;
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.goto("/tools/angle-lab");
  await expect(
    page.getByRole("heading", { name: "Pilot first" }),
  ).toBeVisible();
  await expect(page.getByText("Compare two roof angles.")).toHaveCount(0);
});

test("catalogue cards, theme preference and keyboard access work together", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 840 });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  const consoleErrors: string[] = [];
  page.on("pageerror", (e) => consoleErrors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(m.text());
  });
  await page.goto("/tools");
  const cards = page.locator(".tool-card");
  const first = await cards.nth(0).boundingBox();
  const second = await cards.nth(1).boundingBox();
  expect(first).not.toBeNull();
  expect(second).not.toBeNull();
  expect(second!.x).toBeGreaterThan(first!.x + first!.width);
  expect(second!.y).toBe(first!.y);
  await page.getByRole("combobox", { name: "Appearance" }).selectOption("dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(
    (await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id),
  ).toEqual([]);
  const sample = page.getByRole("link", { name: "View report for Angle Lab" });
  await sample.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Pilot first" }),
  ).toBeVisible();
  await page
    .getByRole("combobox", { name: "Appearance" })
    .selectOption("system");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");
  expect(consoleErrors).toEqual([]);
});
