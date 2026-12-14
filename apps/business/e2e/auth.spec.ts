import { expect, test, type Page } from '@playwright/test';

async function createBusinessAccount(page: Page) {
  const suffix = Date.now();
  const username = `auth-e2e-${suffix}`;
  const storeName = `Auth E2E Store ${suffix}`;
  const password = 'Password123';

  await page.goto('/auth');
  await page.getByRole('tab', { name: 'Sign Up' }).click();
  await page.getByLabel('Store Name').fill(storeName);
  await page.getByLabel('Username').fill(username);
  await page.getByRole('textbox', { name: 'Password' }).fill(password);
  await page.getByRole('button', { name: 'Create Account' }).click();

  await expect(
    page.getByText('Account created. Sign in with your credentials.', {
      exact: true,
    }),
  ).toBeVisible();

  await expect(page.getByRole('tab', { name: 'Sign In' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByLabel('Username')).toHaveValue(username);
  await expect(page.getByRole('textbox', { name: 'Password' })).toHaveValue('');

  return { username, password };
}

test('business can sign up successfully', async ({ page }) => {
  await createBusinessAccount(page);
});

test('business can sign in successfully', async ({ page }) => {
  const { username, password } = await createBusinessAccount(page);

  await page.getByRole('textbox', { name: 'Password' }).fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();

  await expect(page).toHaveURL(/\/$/);
});

test('business can log out successfully', async ({ page }) => {
  const { username, password } = await createBusinessAccount(page);

  await page.getByRole('textbox', { name: 'Password' }).fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();

  await expect(page).toHaveURL(/\/$/, { timeout: 20_000 });

  await page
    .getByRole('complementary', { name: 'Primary sidebar' })
    .getByRole('button', { name: username })
    .click();
  await page.getByRole('menuitem', { name: 'Logout' }).click();

  const logoutDialog = page.getByRole('dialog', {
    name: 'Log out of your account?',
  });

  await expect(logoutDialog).toBeVisible();
  await logoutDialog.getByRole('button', { name: 'Logout' }).click();

  await expect(page).toHaveURL(/\/auth$/);
  await expect(page.getByRole('tab', { name: 'Sign In' })).toHaveAttribute(
    'aria-selected',
    'true',
  );

  await page.goto('/');

  await expect(page).toHaveURL(/\/auth$/);
});
