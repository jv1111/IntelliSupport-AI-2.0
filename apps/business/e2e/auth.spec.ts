import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';

import { signIn, TEST_PASSWORD, TEST_USERNAME } from './helpers/auth';

const TEST_STORE_NAME = 'E2E Test Store';

test('successfully registers and redirects to the business dashboard', async ({
  page,
}) => {
  const username = `e2e${Date.now()}${randomUUID().replaceAll('-', '').slice(0, 8)}`;
  const storeName = `E2E Store ${username}`;

  await page.goto('/auth');

  await page.getByRole('tab', { name: 'Sign Up' }).click();

  await page.locator('input[name="storeName"]').fill(storeName);
  await page.locator('input[name="username"]').fill(username);
  await page.locator('input[name="password"]').fill('TestPassword2027!');

  await page.getByRole('button', { name: 'Create Account' }).click();

  await page.waitForURL((url) => url.pathname === '/', {
    timeout: 60_000,
  });

  await expect(
    page.getByRole('heading', { name: 'Business Overview' }),
  ).toBeVisible();

  await expect(
    page
      .getByRole('complementary', { name: 'Primary sidebar' })
      .getByText(storeName),
  ).toBeVisible();
});

test('signs in with the test account and logs out', async ({ page }) => {
  await page.goto('/auth');

  const initialSignIn = await signIn(page);

  if (initialSignIn.status === 'error') {
    expect(initialSignIn.message).toMatch(
      /invalid|not found|incorrect|credential|does not exist|unknown user|unauthori[sz]ed/i,
    );

    await page.getByRole('tab', { name: 'Sign Up' }).click();

    await page.locator('input[name="storeName"]').fill(TEST_STORE_NAME);
    await page.locator('input[name="username"]').fill(TEST_USERNAME);
    await page.locator('input[name="password"]').fill(TEST_PASSWORD);

    await page.getByRole('button', { name: 'Create Account' }).click();

    await expect(
      page.getByText('Account created. Sign in with your credentials.'),
    ).toBeVisible({ timeout: 15_000 });

    const registrationSignIn = await signIn(page);

    expect(
      registrationSignIn.status,
      registrationSignIn.status === 'error'
        ? `Sign-in after registration failed: ${registrationSignIn.message}`
        : undefined,
    ).toBe('success');
  }

  await expect(
    page.getByRole('heading', { name: 'Business Overview' }),
  ).toBeVisible();

  const sidebar = page.getByRole('complementary', {
    name: 'Primary sidebar',
  });

  await sidebar.getByRole('button', { name: /Business Workspace/ }).click();

  const profileMenu = page.getByRole('menu', { name: 'Profile menu' });

  await profileMenu
    .getByRole('menuitem', { name: 'Logout', exact: true })
    .click();

  const logoutDialog = page.getByRole('dialog', {
    name: 'Log out of your account?',
  });

  await logoutDialog
    .getByRole('button', { name: 'Logout', exact: true })
    .click();

  await page.waitForURL((url) => url.pathname === '/auth', {
    timeout: 15_000,
  });

  await expect(
    page.getByRole('heading', { name: 'Welcome back' }),
  ).toBeVisible();
});
