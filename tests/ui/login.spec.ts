import { test } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { InventoryPage } from '../../pages/InventoryPage';
import users from '../../data/users.json';

/** One row of data/users.json. expectedError null means the login should succeed. */
type LoginCase = {
  case: string;
  username: string;
  password: string;
  expectedError: string | null;
};

// One test body, run once per row of the data file.
for (const user of users as LoginCase[]) {
  test(`login: ${user.case}`, async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.open();
    await loginPage.login(user.username, user.password);

    if (user.expectedError === null) {
      await new InventoryPage(page).expectLoaded();
    } else {
      await loginPage.expectError(user.expectedError);
    }
  });
}
