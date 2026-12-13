import { expect, test, type Page } from '@playwright/test';

async function registerBusinessAccount(page: Page) {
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

  return { username, password };
}

async function signIn(page: Page, username: string, password: string) {
  await page.getByLabel('Username').fill(username);
  await page.getByRole('textbox', { name: 'Password' }).fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();
}

test('shows an error when login credentials are invalid', async ({ page }) => {
  await page.goto('/auth');

  await signIn(page, `missing-auth-e2e-${Date.now()}`, 'Password123');

  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/auth$/);
});

test('signs in and preserves the session after a page reload', async ({
  page,
}) => {
  const account = await registerBusinessAccount(page);

  await signIn(page, account.username, account.password);

  await expect(page).toHaveURL(/\/$/);

  const profileButton = page.getByRole('button', {
    name: new RegExp(account.username),
  });

  await expect(profileButton).toBeVisible();

  await page.reload();

  await expect(profileButton).toBeVisible();
});

test('redirects unauthenticated visitors from protected routes', async ({
  page,
}) => {
  await page.goto('/products');

  await expect(page).toHaveURL(/\/auth$/);
  await expect(page.getByRole('tab', { name: 'Sign In' })).toBeVisible();
});

test('allows logout cancellation and revokes the session when confirmed', async ({
  page,
}) => {
  const account = await registerBusinessAccount(page);

  await signIn(page, account.username, account.password);
  await expect(page).toHaveURL(/\/$/);

  const profileButton = page.getByRole('button', {
    name: new RegExp(account.username),
  });

  await profileButton.click();
  await page.getByRole('menuitem', { name: 'Logout' }).click();

  const dialog = page.getByRole('dialog', {
    name: 'Log out of your account?',
  });

  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();

  await expect(dialog).toHaveCount(0);
  await expect(profileButton).toBeVisible();

  await profileButton.click();
  await page.getByRole('menuitem', { name: 'Logout' }).click();

  const confirmation = page.getByRole('dialog', {
    name: 'Log out of your account?',
  });

  await confirmation.getByRole('button', { name: 'Logout' }).click();

  await expect(page).toHaveURL(/\/auth$/);

  await page.goto('/products');

  await expect(page).toHaveURL(/\/auth$/);
});
