import { expect, test } from "@playwright/test";

test.describe("AIRWISE End-to-End Flow (Desktop & Mobile, No Required Credentials)", () => {
  test("loads landing page, launches Kolkata Family preset, and navigates core modules", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByText("AIRWISE", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Kolkata Family" }),
    ).toBeVisible();

    await page.getByRole("button", { name: /Load Kolkata Family/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole("heading", { name: /Kolkata Command Center/i })).toBeVisible();

    // Verify Indoor Air Advisor deterministic calculation works without credentials
    await page.goto("/indoor");
    await expect(page.getByText("Calculated ACH", { exact: true })).toBeVisible();
    await expect(page.getByText("Room Volume", { exact: true })).toBeVisible();

    // Verify Impact Intelligence loads and computes exposure proxy
    await page.goto("/impact");
    await expect(page.getByText("Educational Exposure Proxy Delta", { exact: true })).toBeVisible();
  });
});
