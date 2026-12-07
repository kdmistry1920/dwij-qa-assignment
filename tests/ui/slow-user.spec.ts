import { test } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { InventoryPage } from '../../pages/InventoryPage';
import { PASSWORD, USERS } from '../../data/accounts';

// performance_glitch_user is deliberately slow after login. There is no fixed sleep here:
// each check retries until it is true, so the test moves on as soon as the page is ready,
// and only fails if the page is still not ready after SLOW_TIMEOUT.
const SLOW_TIMEOUT = 20_000;

test('slow user: performance_glitch_user still sees the product list', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const inventory = new InventoryPage(page);

  await loginPage.open();
  await loginPage.login(USERS.performanceGlitch, PASSWORD);

  // Called with the long timeout directly, so the 10 s default never applies to these checks.
  await inventory.expectLoaded(SLOW_TIMEOUT);
});
