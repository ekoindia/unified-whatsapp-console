import { expect, test } from "@playwright/test";

function unique(label: string): string {
  return `${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

test("a new owner follows the guided workspace setup", async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("What should we call you?").fill("Biz Tester");
  await page.getByLabel("Email address").fill(`${unique("e2e-biz")}@example.com`);
  await page.getByLabel("Company or organization").fill(unique("Biz Org"));
  await page.getByRole("textbox", { name: /password/i }).fill("correct-horse-battery-9");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/");

  await expect(page.getByRole("heading", { name: /Let's send your first WhatsApp message/ })).toBeVisible();
  await expect(page.getByText("WELCOME · STEP 1 OF 3")).toBeVisible();
  await expect(
    page.getByRole("complementary", { name: "What happens next" }).getByText("Connect WhatsApp"),
  ).toBeVisible();

  const businessName = unique("Kiosk");
  await page.getByLabel("What should we call this business?").fill(businessName);
  await Promise.all([
    page.waitForResponse((r) => r.url().includes("/api/v1/businesses/") && r.request().method() === "POST"),
    page.getByRole("button", { name: "Continue" }).click(),
  ]);
  await expect(page).toHaveURL(/\/setup/);
  await expect(
    page.getByRole("heading", { name: "Connect WhatsApp and send your first message", exact: true }),
  ).toBeVisible();
});
