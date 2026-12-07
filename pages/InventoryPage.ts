import { expect, type Locator, type Page } from '@playwright/test';
import { toCents } from '../utils/money';

/** The options in the sort dropdown: the value attribute, and the text shown once chosen. */
export const SORT = {
  nameAZ: { value: 'az', label: 'Name (A to Z)' },
  nameZA: { value: 'za', label: 'Name (Z to A)' },
  priceLowHigh: { value: 'lohi', label: 'Price (low to high)' },
  priceHighLow: { value: 'hilo', label: 'Price (high to low)' },
} as const;

type SortOption = (typeof SORT)[keyof typeof SORT];

/** The product list shown after a successful login ("/inventory.html"). */
export class InventoryPage {
  readonly title: Locator;
  readonly items: Locator;
  readonly prices: Locator;
  readonly sortDropdown: Locator;
  readonly activeSort: Locator;
  readonly cartBadge: Locator;
  readonly cartLink: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByTestId('title');
    this.items = page.getByTestId('inventory-item');
    this.prices = page.getByTestId('inventory-item-price');
    this.sortDropdown = page.getByTestId('product-sort-container');
    this.activeSort = page.getByTestId('active-option');
    this.cartBadge = page.getByTestId('shopping-cart-badge');
    this.cartLink = page.getByTestId('shopping-cart-link');
  }

  /**
   * Adds the product at position `index` (0 = first) to the cart.
   * Returns its name and price as read from the page, so tests never hard-code them.
   */
  async addToCart(index: number): Promise<{ name: string; priceCents: number }> {
    const item = this.items.nth(index);
    const name = await item.getByTestId('inventory-item-name').innerText();
    const priceCents = toCents(await item.getByTestId('inventory-item-price').innerText());
    await item.getByRole('button', { name: 'Add to cart' }).click();
    // The button turning into "Remove" confirms the click was handled.
    await expect(item.getByRole('button', { name: 'Remove' }), `"${name}" added to cart`).toBeVisible();
    return { name, priceCents };
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }

  /** Chooses a sort option and waits until the page shows it as the active sort. */
  async sortBy(option: SortOption): Promise<void> {
    await this.sortDropdown.selectOption(option.value);
    await expect(this.activeSort, 'sort shown as active').toHaveText(option.label);
  }

  /** Every product price on the page, top to bottom, in cents. */
  async priceList(): Promise<number[]> {
    const texts = await this.prices.allTextContents();
    return texts.map(toCents);
  }

  /**
   * Passes once the product list is on screen; fails with a clear message if it never is.
   * `timeout` (ms) is how long each check may keep retrying; leave it out to use the
   * config default (10 s). Pass a longer one for a slow user.
   */
  async expectLoaded(timeout?: number): Promise<void> {
    await expect(this.page, 'should be on the inventory page').toHaveURL(/\/inventory\.html$/, { timeout });
    await expect(this.title, 'page title').toHaveText('Products', { timeout });
    await expect(this.items.first(), 'at least one product is shown').toBeVisible({ timeout });
  }
}
