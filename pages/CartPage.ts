import { expect, type Locator, type Page } from '@playwright/test';

/** The cart ("/cart.html"). */
export class CartPage {
  readonly items: Locator;
  readonly checkoutButton: Locator;

  constructor(private readonly page: Page) {
    this.items = page.getByTestId('inventory-item');
    this.checkoutButton = page.getByTestId('checkout');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page, 'should be on the cart page').toHaveURL(/\/cart\.html$/);
  }

  async checkout(): Promise<void> {
    await this.checkoutButton.click();
  }
}
