import { expect, test } from '@playwright/test';

test('seller can create, edit, and delete a product', async ({ page }) => {
  const suffix = Date.now();
  const username = `product-e2e-${suffix}`;
  const storeName = `Product E2E Store ${suffix}`;
  const originalName = `Test Product ${suffix}`;
  const updatedName = `Updated Product ${suffix}`;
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
  await page.getByRole('textbox', { name: 'Password' }).fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto('/products/new');
  await page.getByLabel('Product Name').fill(originalName);
  await page.getByLabel('Model / SKU').fill(`SKU-${suffix}`);
  await page.getByLabel('Description').fill('A product created by Playwright.');
  await page.getByRole('button', { name: 'Create Product' }).click();

  await expect(page).toHaveURL(/\/products$/, { timeout: 20_000 });
  await expect(page.getByRole('heading', { name: originalName })).toBeVisible();

  await page.getByRole('button', { name: 'Edit' }).click();
  await expect(page).toHaveURL(/\/products\/[^/]+\/edit$/);
  const productName = page.getByRole('textbox', { name: 'Product Name' });
  await expect(productName).toBeVisible();
  await productName.fill(updatedName);
  await expect(productName).toHaveValue(updatedName);
  await page
    .locator('textarea[name="description"]:visible')
    .fill('Updated by Playwright.');
  await page.getByRole('button', { name: 'Save Changes' }).click();

  await expect(page).toHaveURL(/\/products$/, { timeout: 20_000 });
  await expect(page.getByRole('heading', { name: updatedName })).toBeVisible();

  await page.getByRole('button', { name: `Delete ${updatedName}` }).click();
  await page.getByLabel('Type DELETE to confirm').fill('DELETE');
  await page.getByRole('button', { name: 'Delete product' }).click();

  await expect(page.getByRole('heading', { name: updatedName })).toHaveCount(0);
});
