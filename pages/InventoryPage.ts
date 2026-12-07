import { expect, type Locator, type Page } from '@playwright/test';

/** The product list shown after a successful login ("/inventory.html"). */
export class InventoryPage {
  readonly title: Locator;
  readonly items: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByTestId('title');
    this.items = page.getByTestId('inventory-item');
  }

  /** Passes once the product list is on screen; fails with a clear message if it never is. */
  async expectLoaded(): Promise<void> {
    await expect(this.page, 'should be on the inventory page').toHaveURL(/\/inventory\.html$/);
    await expect(this.title, 'page title').toHaveText('Products');
    await expect(this.items.first(), 'at least one product is shown').toBeVisible();
  }
}
