import { expect, test } from "@playwright/test";

test.describe("Authentication & Responsive Layout", () => {
  test("unauthenticated access to /superadmin redirects to /login", async ({ page }) => {
    await page.goto("/superadmin");
    await expect(page).toHaveURL(/\/login\?redirect=/);
    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
  });

  test("login page renders without horizontal overflow on mobile and desktop", async ({ page }) => {
    await page.goto("/login");
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);
  });
});
