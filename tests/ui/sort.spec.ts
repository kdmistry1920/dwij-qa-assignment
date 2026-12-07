import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { InventoryPage, SORT } from '../../pages/InventoryPage';
import { PASSWORD, USERS } from '../../data/accounts';

test('sort by price: low to high puts prices in ascending order', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventory = new InventoryPage(page);
  await loginPage.open();
  await loginPage.login(USERS.standard, PASSWORD);
  await inventory.expectLoaded();

  await inventory.sortBy(SORT.priceLowHigh);

  const prices = await inventory.priceList();
  expect(prices.length, 'number of prices read from the page').toBeGreaterThan(1);
  // Sort a copy in code and compare: the page order must equal the ascending order.
  const ascending = [...prices].sort((a, b) => a - b);
  expect(prices, 'prices (in cents) should be in ascending order').toEqual(ascending);
});
