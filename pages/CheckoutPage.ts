import { expect, type Locator, type Page } from '@playwright/test';
import { toCents } from '../utils/money';

/**
 * The two checkout screens:
 * step one ("/checkout-step-one.html") asks for name and postcode,
 * step two, the overview ("/checkout-step-two.html"), shows the items and the totals.
 */
export class CheckoutPage {
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly postalCode: Locator;
  readonly continueButton: Locator;
  readonly overviewItems: Locator;
  readonly itemTotalLabel: Locator;
  readonly taxLabel: Locator;
  readonly totalLabel: Locator;

  constructor(private readonly page: Page) {
    this.firstName = page.getByTestId('firstName');
    this.lastName = page.getByTestId('lastName');
    this.postalCode = page.getByTestId('postalCode');
    this.continueButton = page.getByTestId('continue');
    this.overviewItems = page.getByTestId('inventory-item');
    this.itemTotalLabel = page.getByTestId('subtotal-label'); // "Item total: $39.98"
    this.taxLabel = page.getByTestId('tax-label'); // "Tax: $3.20"
    this.totalLabel = page.getByTestId('total-label'); // "Total: $43.18"
  }

  /** Fills step one and continues to the overview. */
  async enterInformation(firstName: string, lastName: string, postalCode: string): Promise<void> {
    await this.firstName.fill(firstName);
    await this.lastName.fill(lastName);
    await this.postalCode.fill(postalCode);
    await this.continueButton.click();
    await expect(this.page, 'should be on the checkout overview').toHaveURL(/\/checkout-step-two\.html$/);
  }

  /** The three amounts on the overview, in cents. */
  async totals(): Promise<{ itemTotal: number; tax: number; total: number }> {
    return {
      itemTotal: toCents(await this.itemTotalLabel.innerText()),
      tax: toCents(await this.taxLabel.innerText()),
      total: toCents(await this.totalLabel.innerText()),
    };
  }
}
