import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

export class Vorabcheck {
  readonly page: Page;
  readonly url: string = "";
  readonly initialStep: string = "";
  readonly nextButtonName = "_action";

  constructor(page: Page) {
    this.page = page;
  }

  async goto() {
    await this.page.goto(this.url);
  }

  async assertInitialStep() {
    const firstStepRegex = new RegExp(`.+${this.url}/${this.initialStep}$`);
    await expect(this.page).toHaveURL(firstStepRegex);
  }

  async select(field: string, option: string) {
    await this.page
      .locator(`input[name="${field}"][value="${option}"]`)
      .check();
  }

  async clickNext() {
    await this.page.locator(`button[name="${this.nextButtonName}"]`).click();
    await this.page.waitForLoadState("load");
    /**
     * waitForNavigation() is 'deprecated' (not actually, just discouraged) for its inherent raciness.
     * However, as we don't know what the next page's url is going to be beforehand,
     * we can't drop-in the replacement waitForURL().
     *
     * see https://github.com/microsoft/playwright/issues/20853 for a discussion,
     */
    await this.page.waitForNavigation();
  }

  async clickNextWithoutJavaScript() {
    await this.page
      .locator(`button[name="${this.nextButtonName}"]`)
      .dispatchEvent("click");
    // .click(); // This should technically be a click, but we are having issues with the stability of the next buttons on pages with AutoSuggestInpux
  }

  async fillRadioPage(field: string, option: string) {
    await this.select(field, option);
    await this.clickNext();
  }

  async fillInputPage(field: string, value: string) {
    await this.page.locator(`input[name="${field}"]`).fill(value);
    await this.clickNext();
  }

  async fillDropdownPage(field: string, value: string) {
    await this.page.locator(`select[name="${field}"]`).selectOption(value);
    await this.clickNext();
  }

  async fillRadioPageNonJavascript(field: string, option: string) {
    await this.select(field, option);
    await this.clickNextWithoutJavaScript();
  }

  async fillInputPageNonJavascript(field: string, value: string) {
    await this.page.locator(`input[name="${field}"]`).fill(value);
    await this.clickNextWithoutJavaScript();
  }

  async fillMultipleInputPageNonJavascript(
    fields: Array<{ field: string; value: string }>,
  ) {
    for (const { field, value } of fields) {
      await this.page.locator(`input[name="${field}"]`).fill(value);
    }
    await this.clickNextWithoutJavaScript();
  }

  async fillDropdownPageNonJavascript(field: string, value: string) {
    await this.page.locator(`select[name="${field}"]`).selectOption(value);
    await this.clickNextWithoutJavaScript();
  }

  async fillAutoSuggestInputPage(field: string, value: string) {
    const name = field.replace(/^input-/, "");
    await this.page.waitForSelector(`[data-testid=${field}-loaded]`);
    await this.page.locator(`input[id="${field}"]`).fill(value);
    // Scope to this field's menu (react-select's listbox id is built from instanceId = name),
    // so a menu of another auto-suggest field on the same page can never be picked
    const menuItem = this.page
      .locator(`#react-select-${name}-listbox`)
      .getByTestId("auto-suggest-input-menu-item")
      .first();
    await expect(menuItem).toBeVisible();
    await menuItem.dispatchEvent("click");
    // Make sure the selection really landed in the form before continuing
    await expect(
      this.page.locator(`input[type="hidden"][name="${name}"]`),
    ).not.toHaveValue("");
  }

  async fillMultipleAutoSuggestInputPage(
    fields: Array<{ field: string; value: string }>,
  ) {
    for (const { field, value } of fields) {
      await this.fillAutoSuggestInputPage(field, value);
    }
    await this.clickNext();
  }
}
