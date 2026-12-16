import { test, expect } from "@playwright/test";
import { CookieSettings } from "../domains/shared/CookieSettings";

test.describe("Data submission", () => {
  test("radio group value is restored", async ({ page }) => {
    await page.goto("/beratungshilfe/vorabcheck");
    const cookieSettings = new CookieSettings(page);
    await cookieSettings.acceptCookieBanner();

    await page.locator(`button[name="_action"]`).click();
    await page.getByLabel("Ja").click();
    await page.locator(`button[name="_action"]`).click();
    await page.getByLabel("Ja, komplett").click();
    await page.locator(`button[name="_action"]`).click();
    await expect(
      page.getByText("wahrscheinlich keine Beratungshilfe"),
    ).toBeVisible();
    await page
      .getByRole("link", { name: "Zur vorherigen Frage", exact: true })
      .click();
    await expect(page.getByLabel("Ja, komplett")).toBeChecked();
  });

  test("should open dialog for unsaved changes", async ({ page }) => {
    await page.goto("/beratungshilfe/vorabcheck");
    const cookieSettings = new CookieSettings(page);
    await cookieSettings.acceptCookieBanner();

    await page.locator(`button[name="_action"]`).click();
    await page.getByLabel("Ja").click();
    await page.locator(`button[name="_action"]`).click();
    await page.waitForURL(
      "/beratungshilfe/vorabcheck/rechtsschutzversicherung-details",
    );

    await page.getByTestId("back-button").click();

    await page.getByLabel("Nein").click();
    await page.getByTestId("back-button").click();

    await expect(
      page.getByText("Änderungen sind noch nicht gespeichert"),
    ).toBeVisible();
  });
});
