import { expect, test, type Page } from '@playwright/test';

async function createSignedInBusiness(page: Page) {
  const suffix = Date.now();
  const username = `product-validation-e2e-${suffix}`;
  const storeName = `Product Validation Store ${suffix}`;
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

  await page.getByRole('textbox', { name: 'Password' }).fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/$/);

  return suffix;
}

test('seller can create, edit, and delete a product', async ({ page }) => {
  const suffix = await createSignedInBusiness(page);
  const originalName = `Test Product ${suffix}`;
  const updatedName = `Updated Product ${suffix}`;
  const hasGcsBucket = Boolean(process.env.GCS_BUCKET_NAME?.trim());
  const productImage = {
    name: 'product.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC',
      'base64',
    ),
  };

  await page.goto('/products/new');
  await page.getByLabel('Product Name').fill(originalName);
  await page.getByLabel('Model / SKU').fill(`SKU-${suffix}`);
  await page.getByLabel('Description').fill('A product created by Playwright.');

  if (hasGcsBucket) {
    await page
      .locator('input[name="productImage"]')
      .setInputFiles(productImage);
  }

  await page.getByRole('button', { name: 'Create Product' }).click();

  await expect(page).toHaveURL(/\/products$/, { timeout: 20_000 });
  await expect(page.getByRole('heading', { name: originalName })).toBeVisible();

  if (hasGcsBucket) {
    const image = page.getByRole('img', { name: originalName });
    await expect(image).toBeVisible();
    await expect(image).not.toHaveAttribute('src', /sample-items/);
  }

  await page.getByRole('button', { name: 'Edit' }).click();
  await expect(page).toHaveURL(/\/products\/[^/]+\/edit$/);
  const productName = page.getByRole('textbox', { name: 'Product Name' });
  await expect(productName).toBeVisible();
  await productName.fill(updatedName);
  await expect(productName).toHaveValue(updatedName);
  await page
    .locator('textarea[name="description"]:visible')
    .fill('Updated by Playwright.');

  if (hasGcsBucket) {
    await page
      .locator('form')
      .filter({ has: page.getByRole('button', { name: 'Save Changes' }) })
      .locator('input[name="productImage"]')
      .setInputFiles(productImage);
  }

  await page.getByRole('button', { name: 'Save Changes' }).click();

  await expect(page).toHaveURL(/\/products$/, { timeout: 20_000 });
  await expect(page.getByRole('heading', { name: updatedName })).toBeVisible();

  if (hasGcsBucket) {
    const image = page.getByRole('img', { name: updatedName });
    await expect(image).toBeVisible();
    await expect(image).not.toHaveAttribute('src', /sample-items/);

    await page.getByRole('button', { name: 'Edit' }).click();
    await page.getByRole('button', { name: 'Remove' }).click();
    await page.getByRole('button', { name: 'Save Changes' }).click();

    await expect(page).toHaveURL(/\/products$/, { timeout: 20_000 });
    await expect(page.getByRole('img', { name: updatedName })).toHaveAttribute(
      'src',
      /sample-items/,
    );
  }

  await page.getByRole('button', { name: `Delete ${updatedName}` }).click();
  await page.getByLabel('Type DELETE to confirm').fill('DELETE');
  await page.getByRole('button', { name: 'Delete product' }).click();

  await expect(page.getByRole('heading', { name: updatedName })).toHaveCount(0);
});

test('requires a product name and description', async ({ page }) => {
  await createSignedInBusiness(page);
  await page.goto('/products/new');

  const productName = page.getByLabel('Product Name');
  const description = page.locator('textarea[name="description"]');

  await description.fill('A product description.');

  await page.getByRole('button', { name: 'Create Product' }).click();

  await expect
    .poll(() =>
      productName.evaluate(
        (element) => (element as HTMLInputElement).validity.valueMissing,
      ),
    )
    .toBe(true);

  await productName.fill('Validation Product');
  await description.fill('');

  await page.getByRole('button', { name: 'Create Product' }).click();

  await expect
    .poll(() =>
      description.evaluate(
        (element) => (element as HTMLTextAreaElement).validity.valueMissing,
      ),
    )
    .toBe(true);

  await expect(page).toHaveURL(/\/products\/new$/);
});

test('rejects unsupported product image formats', async ({ page }) => {
  await createSignedInBusiness(page);
  await page.goto('/products/new');

  await page.getByLabel('Product Name').fill('Invalid Image Product');
  await page
    .locator('textarea[name="description"]')
    .fill('Testing an unsupported image format.');

  await page.locator('input[name="productImage"]').setInputFiles({
    name: 'product.gif',
    mimeType: 'image/gif',
    buffer: Buffer.from('GIF89a'),
  });

  await page.getByRole('button', { name: 'Create Product' }).click();

  await expect(
    page.getByText('Only JPG, PNG, and WEBP images are supported.', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/products\/new$/);
});

test('rejects product images larger than 5 MB', async ({ page }) => {
  await createSignedInBusiness(page);
  await page.goto('/products/new');

  await page.getByLabel('Product Name').fill('Oversized Image Product');
  await page
    .locator('textarea[name="description"]')
    .fill('Testing the maximum image size.');

  await page.locator('input[name="productImage"]').setInputFiles({
    name: 'large-image.png',
    mimeType: 'image/png',
    buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
  });

  await page.getByRole('button', { name: 'Create Product' }).click();

  await expect(
    page.getByText('Product images must not exceed 5 MB.', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/products\/new$/);
});
