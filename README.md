# Dwij AI – QA Automation practical assignment

TypeScript + [Playwright Test](https://playwright.dev) for both parts:

- **Part 1:** UI tests for https://www.saucedemo.com (login, sorting, checkout totals, slow user)
- **Part 2:** `compareRecords` (the assignment's `compare_records`), which compares two lists of records, plus a CSV loader and a report formatter

## Install and run

Needs **Node.js 18 or newer** and git. Run from the project folder after cloning.

**Part 1 – UI tests**
```bash
npm ci
npx playwright install chromium
npm run test:ui
```

**Part 2 – data comparison**
```bash
npm ci
npm run compare      # prints the report for data/expected.csv vs data/actual.csv
npm run test:unit    # unit tests for the rules and edge cases
```

`npm test` runs both parts. Other useful commands:

| Command | What it does |
|---|---|
| `npx playwright test login` | run one spec file |
| `npx playwright test --headed` | watch the browser |
| `npx playwright test --debug` | step through a test with the Playwright Inspector |
| `npx playwright show-report` | open the HTML report (screenshots and traces of failures) |
| `npm run compare -- a.csv b.csv key` | compare any two CSV files on a chosen key column |

### Configuration

The base URL, browser and headless mode are read in `playwright.config.ts` from environment variables, with defaults. No test contains them. To override, copy `.env.example` to `.env`, or set them for one run:

```bash
BROWSER=firefox npm run test:ui          # bash (run `npx playwright install firefox` first)
$env:BROWSER="firefox"; npm run test:ui  # PowerShell
```

| Variable | Default |
|---|---|
| `BASE_URL` | `https://www.saucedemo.com` |
| `BROWSER` | `chromium` (or `firefox`, `webkit`) |
| `HEADLESS` | `true` |

## Folder structure and why

```
├── playwright.config.ts    all environment settings: base URL, browser, timeouts, screenshots, test-id attribute
├── pages/                  Page Objects, one class per screen
│   ├── LoginPage.ts
│   ├── InventoryPage.ts      product list, sorting, add to cart, cart badge
│   ├── CartPage.ts
│   └── CheckoutPage.ts       customer details form and overview totals
├── utils/money.ts          "$29.99" -> 2999 (integer cents)
├── data/
│   ├── users.json            login test data (one row per case)
│   ├── accounts.ts           public practice usernames and password
│   ├── expected.csv          Part 2 sample data from the assignment
│   └── actual.csv
├── src/                    Part 2 logic, no browser
│   ├── compareRecords.ts
│   ├── csvLoader.ts
│   └── report.ts
├── scripts/compare.ts      command-line runner for Part 2
└── tests/
    ├── ui/                 Part 1 specs: login, sort, checkout, slow-user
    └── unit/               Part 2 specs: compareRecords, csvLoader, report
```

- **Tests say *what* is checked; page objects know *how* to use a screen.** If a screen changes, only its page class changes.
- **Test data lives in `data/`**, not in test bodies. The login test is one test body that runs once per row of `users.json`.
- **Part 2 is kept apart from the UI code.** `src/` has no Playwright dependency.
- **One runner for both parts.** Playwright has two projects: `ui` (browser) and `unit` (no browser, because those tests never request a `page`).

## Locator strategy

I locate elements with `getByTestId(...)` on SauceDemo's `data-test` attributes (`testIdAttribute: 'data-test'` in the config), because these attributes exist for testing and do not change when styling, layout or wording change. CSS classes and XPath positions do change. The one exception is the add-to-cart button, found with `getByRole('button', { name: 'Add to cart' })` inside a product card, so the test can pick any product without knowing its name.

## Wait strategy

There are **no fixed sleeps** (`waitForTimeout`, `setTimeout`) anywhere. Every wait is tied to a condition:

- Playwright **auto-waits** for an element to be visible and enabled before clicking or filling it.
- **Web-first assertions** (`await expect(locator).toHaveText(...)`, `toHaveURL`, `toBeVisible`) re-check until the condition holds or the timeout ends. The default timeout is 10 s, set once in the config.
- **After an action, the code waits for its visible effect.** After sorting, it waits for the dropdown to show the chosen option before reading prices. After "Add to cart", it waits for the button to turn into "Remove".
- **Slow user:** `performance_glitch_user` is deliberately slow after login. The test passes a 20 s timeout directly into `InventoryPage.expectLoaded(20_000)`, so the longer limit applies to those checks and nothing waits on the shorter default first. The test continues as soon as the page is ready. It passed 10 out of 10 runs with `npx playwright test slow-user --repeat-each=10`.

**Reliability settings:**
- Tests share nothing; each one gets a fresh browser context. Runs are fully parallel, so each test also runs alone and in any order.
- `retries: 0`, so a flaky test fails instead of being hidden.
- A failure prints the assertion's own message (for example `prices (in cents) should be in ascending order`) and saves a **screenshot** and a **trace** in `test-results/`.

## What the UI tests check

| Spec | Checks |
|---|---|
| `login.spec.ts` | One test body, 4 rows from `data/users.json`: `standard_user` reaches the product list; `locked_out_user` sees the locked-out message; a wrong password sees the invalid-credentials message; an empty username sees "Username is required". |
| `sort.spec.ts` | Chooses "Price (low to high)", reads every price from the page, and asserts the list equals a copy sorted in code. No prices are hard-coded. |
| `checkout.spec.ts` | Adds the first two products and reads their prices from the page. Asserts the cart badge is `2`, checks out, then asserts *item total = price 1 + price 2* and *total = item total + tax*, all in integer cents. |
| `slow-user.spec.ts` | `performance_glitch_user` reaches the product list, using condition-based waits with a 20 s limit. |

## Part 2 – result on the sample data

`npm run compare` prints:

```
Missing (in expected, not in actual): P1004
Unexpected (in actual, not in expected): P1006
Mismatched:
  P1003  premium: expected "980.00", actual "890.00"
  P1005  status: expected "Active", actual "Cancelled"
```

| Key | Result | Why |
|---|---|---|
| P1001 | **not a difference** | `1500.00` vs `1500` are equal as numbers; `Active` vs `active` differ only in case. |
| P1002 | **not a difference** | `Ravi Kumar` vs `ravi kumar` differ only in case; `2200.50` vs `2200.5` are equal as numbers. The row also appears in a different position, and row order does not matter. |
| P1003 | **mismatched: premium** | `980.00` vs `890.00` are different numbers. |
| P1004 | **missing** | It is in expected but not in actual. |
| P1005 | **mismatched: status** | `Active` vs `Cancelled` are different text. |
| P1006 | **unexpected** | It is in actual but not in expected. |

`compareRecords` returns data only:

```ts
{
  missing: ['P1004'],
  unexpected: ['P1006'],
  mismatched: [
    { key: 'P1003', differences: [{ field: 'premium', expected: '980.00', actual: '890.00' }] },
    { key: 'P1005', differences: [{ field: 'status', expected: 'Active', actual: 'Cancelled' }] },
  ],
}
```

`formatReport` turns that into the text above. The unit tests in `tests/unit/` cover:
- row order and empty inputs;
- numeric equality (`1500` = `1500.00`), and values that only *look* numeric (`""`, `NaN`, `1e3`, `1,500`);
- trimming and case;
- a field present on only one side;
- duplicate keys in either input;
- rows without a key;
- CSV quoting, line endings and malformed lines.

## Assumptions

**Part 1**
- The login data has a fourth, optional row (empty username) on top of the three required ones. Error messages are checked as exact text from the site.
- "Any two products" means the first two in the default list. Names and prices are read from the page, not hard-coded.
- Prices are parsed to integer cents (`$29.99` → `2999`) so sums are exact and there are no floating-point rounding errors.
- 20 s is a generous upper limit for the slow user. In 10 parallel runs, the whole test took 7–14 s, including browser start-up and login.

**Part 2**
- The function is named `compareRecords`, the TypeScript naming style for the assignment's `compare_records`.
- **Keys:**
  - Leading and trailing spaces are trimmed, but keys are otherwise matched exactly (`P1001` ≠ `p1001`), because IDs are identifiers.
  - A row with no key value is an error.
  - A duplicate key (after trimming) in either input is an error naming the key and the list.
- **Values:** a value counts as a number only if it is a plain decimal (`1500`, `-12.5`, `2200.50`, `.5`). Two such values are compared as numbers. Anything else is compared as text with outer spaces and case ignored; spaces *inside* text still count. This avoids JavaScript treating `""` as `0` or `"Infinity"` as a number.
- **Fields:** all fields from both rows are compared, except the key. A field present on only one side is reported as a difference, shown as `(no field)`. A missing field and an empty value are not the same.
- **Output:** results are sorted by key, so they never depend on input order.
- **CSV:**
  - The first line is the header, and header names are trimmed.
  - Values are kept exactly as written; normalising them is the comparison's job.
  - Quoted values with commas or `""` are supported. Values spanning several lines are not.

## What I would improve with more time

- Run both parts in **CI** (GitHub Actions) on every push, across Chromium, Firefox and WebKit.
- Log in once and reuse the session (`storageState`) for tests where login is not under test, to make them faster.
- Add a test fixture that builds the page objects, removing the repeated `new LoginPage(page)` setup lines.
- Use a decimal library in Part 2 for numbers with more than about 15 significant digits. Plain JavaScript numbers are exact for values like the sample data but not for every possible number.
- Allow per-column comparison rules in Part 2 (for example a tolerance for money, or case-sensitive codes).
- Add ESLint and Prettier, plus more SauceDemo scenarios: removing items from the cart, `problem_user`, and checkout form validation.

## Use of AI tools

I used **Claude (Anthropic), through Claude Code**, as an assistant throughout this assignment:
- to plan the structure and the order of the steps;
- to write the code and the tests;
- to explain each file line by line;
- to draft this README.

The work was done in small steps, one commit per step. At each step I ran the tests, reviewed the code and its explanation, and approved it before it was committed. The commits carry a `Co-Authored-By: Claude` line to make this visible. The design decisions and the final responsibility for the code are mine.

The SauceDemo usernames and the password `secret_sauce` are the public practice credentials printed on the site's login page. No other credentials or personal data are stored in this repository.
