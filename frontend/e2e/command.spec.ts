import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

function unique(label: string): string {
  return `${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function registerWithBusiness(page: Page): Promise<void> {
  await page.goto("/register");
  await page.getByLabel("What should we call you?").fill("Command Tester");
  await page.getByLabel("Email address").fill(`${unique("cmd")}@example.com`);
  await page.getByLabel("Company or organization").fill(unique("Cmd Org"));
  await page.getByRole("textbox", { name: /password/i }).fill("correct-horse-battery-9");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/");

  await page.getByLabel("What should we call this business?").fill(unique("First workspace"));
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/setup/);
  await page.goto("/settings");
  await page.getByLabel("New business name").fill(unique("Cmd Biz"));
  await Promise.all([
    page.waitForResponse((r) => r.url().includes("/api/v1/businesses/") && r.request().method() === "POST"),
    page.getByRole("button", { name: "Create business" }).click(),
  ]);
  await page.goto("/");
}

async function ask(page: Page, text: string): Promise<void> {
  await page.getByLabel("Ask a question or say what you want to do").fill(text);
  await page.getByRole("button", { name: "Show me" }).click();
}

test.describe("command home", () => {
  test("answers from real data and refuses what it cannot do", async ({ page }) => {
    await registerWithBusiness(page);
    await expect(page.getByRole("heading", { name: /what would you like to do/i })).toBeVisible();

    // Real analytics call on a brand-new business: an honest empty state, not zeros.
    await ask(page, "Show today's message delivery performance");
    await expect(page.getByRole("heading", { name: "No message activity today" })).toBeVisible();

    await ask(page, "Find messages that failed this week");
    await expect(page.getByRole("heading", { name: "No failed messages in the last 7 days" })).toBeVisible();

    await ask(page, "Show campaigns currently running");
    await expect(page.getByRole("heading", { name: "No campaigns are running" })).toBeVisible();

    await ask(page, "Show unread conversations");
    await expect(page.getByRole("heading", { name: "Nothing unread" })).toBeVisible();

    // Unsupported requests are refused, never guessed at.
    await ask(page, "delete all my contacts");
    await expect(page.getByRole("heading", { name: "I can't do that from here" })).toBeVisible();
    await expect(page.getByText(/Nothing was changed/)).toBeVisible();

    // Launching something that doesn't exist launches nothing.
    await ask(page, "launch campaign Does Not Exist");
    await expect(page.getByRole("heading", { name: /No campaign matches/ })).toBeVisible();

    // Navigation is a plain route change.
    await ask(page, "open templates");
    await expect(page).toHaveURL(/\/templates/);
  });
});
