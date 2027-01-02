import type { Page } from '@playwright/test';

export const TEST_USERNAME = 'test';
export const TEST_PASSWORD = 'password123';

export type SignInAttempt =
  { status: 'success' } | { status: 'error'; message: string };

export async function signIn(page: Page): Promise<SignInAttempt> {
  const signInForm = page.locator('form');
  const signInError = signInForm.locator('[role="alert"]');

  await page.getByLabel('Username', { exact: true }).fill(TEST_USERNAME);
  await page.getByLabel('Password', { exact: true }).fill(TEST_PASSWORD);

  await signInForm
    .getByRole('button', { name: 'Sign In', exact: true })
    .click();

  return Promise.race([
    page
      .waitForURL((url) => url.pathname === '/', { timeout: 15_000 })
      .then(() => ({ status: 'success' as const })),

    signInError
      .waitFor({ state: 'visible', timeout: 15_000 })
      .then(async () => ({
        status: 'error' as const,
        message: (await signInError.innerText()).trim(),
      })),
  ]);
}
