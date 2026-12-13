import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/auth');
  await page.getByRole('tab', { name: 'Sign Up' }).click();
});

test('shows validation errors for an invalid username and password', async ({
  page,
}) => {
  await page.getByLabel('Store Name').fill('Test Store');
  await page.getByLabel('Username').fill('ab');
  await page.getByRole('textbox', { name: 'Password' }).fill('passwordonly');
  await page.getByRole('button', { name: 'Create Account' }).click();

  await expect(
    page.getByText('Username must be at least 3 characters'),
  ).toBeVisible();
  await expect(
    page.getByText('Password must contain at least one letter and one number'),
  ).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Sign Up' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test('requires a store name', async ({ page }) => {
  await page.getByLabel('Username').fill('jeremy');
  await page.getByRole('textbox', { name: 'Password' }).fill('Password123');
  await page.getByRole('button', { name: 'Create Account' }).click();

  await expect(page.getByText('Store name is required')).toBeVisible();
});

test('returns to sign-in after successful signup', async ({ page }) => {
  const username = `e2e-${Date.now()}`;
  const storeName = `e2e-store-${Date.now()}`;

  await page.getByLabel('Store Name').fill(storeName);
  await page.getByLabel('Username').fill(username);
  await page.getByRole('textbox', { name: 'Password' }).fill('Password123');
  await page.getByRole('button', { name: 'Create Account' }).click();

  await expect(page.getByRole('tab', { name: 'Sign In' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(
    page.getByText('Account created. Sign in with your credentials.', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByLabel('Username')).toHaveValue(username);
  await expect(page.getByRole('textbox', { name: 'Password' })).toHaveValue('');
});
