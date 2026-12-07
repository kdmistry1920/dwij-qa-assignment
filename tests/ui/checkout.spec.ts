import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { InventoryPage } from '../../pages/InventoryPage';
import { CartPage } from '../../pages/CartPage';
import { CheckoutPage } from '../../pages/CheckoutPage';
import { PASSWORD, USERS } from '../../data/accounts';

test('checkout: item total is the sum of 2 products and total is item total + tax', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventory = new InventoryPage(page);
  const cart = new CartPage(page);
  const checkout = new CheckoutPage(page);

  await loginPage.open();
  await loginPage.login(USERS.standard, PASSWORD);
  await inventory.expectLoaded();

  // Add the first two products and remember the prices the page showed for them.
  const first = await inventory.addToCart(0);
  const second = await inventory.addToCart(1);
  await expect(inventory.cartBadge, 'cart badge count').toHaveText('2');

  await inventory.openCart();
  await cart.expectLoaded();
  await expect(cart.items, 'items in the cart').toHaveCount(2);
  await cart.checkout();

  await checkout.enterInformation('Test', 'User', '380001');
  await expect(checkout.overviewItems, 'items on the overview').toHaveCount(2);

  const { itemTotal, tax, total } = await checkout.totals();
  expect(itemTotal, `item total should equal ${first.name} + ${second.name} (in cents)`).toBe(
    first.priceCents + second.priceCents,
  );
  expect(total, 'total should equal item total + tax (in cents)').toBe(itemTotal + tax);
});
