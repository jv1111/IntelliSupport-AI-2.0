import { expect, test, type Page } from '@playwright/test';

async function createSignedInBusiness(page: Page) {
  const suffix = Date.now();
  const username = `knowledge-e2e-${suffix}`;
  const storeName = `Knowledge E2E Store ${suffix}`;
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

async function createProduct(page: Page, suffix: number) {
  const productName = `Knowledge Product ${suffix}`;

  await page.goto('/products/new');
  await page.getByLabel('Product Name').fill(productName);
  await page.getByLabel('Model / SKU').fill(`KNOWLEDGE-${suffix}`);
  await page
    .getByLabel('Description')
    .fill('A product created for Knowledge E2E testing.');

  await page.getByRole('button', { name: 'Create Product' }).click();

  await expect(page).toHaveURL(/\/products$/, { timeout: 20_000 });
  await expect(page.getByRole('heading', { name: productName })).toBeVisible();

  return productName;
}

test('seller can create, search, filter, edit, and retain a generic knowledge article', async ({
  page,
}) => {
  const suffix = await createSignedInBusiness(page);
  const articleTitle = `Store Returns ${suffix}`;
  const updatedTitle = `Updated Store Returns ${suffix}`;
  const topic = `Return Policy ${suffix}`;

  await page.goto('/knowledge/new');

  await page.getByLabel('Article Title').fill(articleTitle);
  await page.getByLabel('Topic').fill(topic);
  await page
    .getByLabel('Article Content')
    .fill('Customers can return eligible products within 30 days.');

  await page.getByRole('button', { name: 'Create Article' }).click();

  await expect(page).toHaveURL(/\/knowledge$/, { timeout: 20_000 });

  const genericGroup = page.getByRole('region', {
    name: 'Generic / Store Policy articles',
  });

  await expect(
    genericGroup.getByText(articleTitle, { exact: true }),
  ).toBeVisible();

  const search = page.getByLabel('Search knowledge articles');

  await search.fill(topic);

  await expect(
    genericGroup.getByText(articleTitle, { exact: true }),
  ).toBeVisible();

  await search.fill('missing-knowledge-article');

  await expect(page.getByText(articleTitle, { exact: true })).toHaveCount(0);

  await search.fill('');

  await page.getByRole('tab', { name: 'Generic / Store Policy' }).click();

  await expect(
    genericGroup.getByText(articleTitle, { exact: true }),
  ).toBeVisible();

  await page.getByRole('tab', { name: 'Specific Guidance' }).click();

  await expect(page.getByText(articleTitle, { exact: true })).toHaveCount(0);

  await page.getByRole('tab', { name: 'All Articles' }).click();

  await page.getByRole('button', { name: `Edit ${articleTitle}` }).click();

  await expect(page).toHaveURL(/\/knowledge\/[^/]+\/edit$/);

  await page.getByLabel('Article Title').fill(updatedTitle);
  await page.getByLabel('Topic').fill(`Updated ${topic}`);
  await page
    .getByLabel('Article Content')
    .fill('Updated return policy with a 45-day return period.');

  await page.getByRole('button', { name: 'Save Changes' }).click();

  await expect(page).toHaveURL(/\/knowledge$/, { timeout: 20_000 });

  await expect(
    page
      .getByRole('region', { name: 'Generic / Store Policy articles' })
      .getByText(updatedTitle, { exact: true }),
  ).toBeVisible();

  await page.reload();

  await expect(page.getByText(updatedTitle, { exact: true })).toBeVisible();

  await expect(page.getByText(articleTitle, { exact: true })).toHaveCount(0);
});

test('seller can create a product-specific knowledge article', async ({
  page,
}) => {
  const suffix = await createSignedInBusiness(page);
  const productName = await createProduct(page, suffix);
  const articleTitle = `Product Guidance ${suffix}`;

  await page.goto('/knowledge/new');

  await page.getByLabel('Article Title').fill(articleTitle);

  await page.getByRole('button', { name: 'Article type' }).click();

  await page.getByRole('menuitemradio', { name: 'Specific Guidance' }).click();

  const productField = page.getByRole('combobox', { name: 'Product' });

  await expect(productField).toBeVisible();
  await expect(productField).toHaveValue(/.+/);

  await page.getByLabel('Topic').fill('Product Instructions');
  await page
    .getByLabel('Article Content')
    .fill('Instructions for using this specific product.');

  await page.getByRole('button', { name: 'Create Article' }).click();

  await expect(page).toHaveURL(/\/knowledge$/, { timeout: 20_000 });

  const productGroup = page.getByRole('region', {
    name: `${productName} articles`,
  });

  await expect(
    productGroup.getByText(articleTitle, { exact: true }),
  ).toBeVisible();
});

test('seller can delete a knowledge article', async ({ page }) => {
  const suffix = await createSignedInBusiness(page);
  const articleTitle = `Delete Store Policy ${suffix}`;

  await page.goto('/knowledge/new');
  await page.getByLabel('Article Title').fill(articleTitle);
  await page
    .getByLabel('Article Content')
    .fill('A knowledge article created to verify deletion.');

  await page.getByRole('button', { name: 'Create Article' }).click();

  await expect(page).toHaveURL(/\/knowledge$/, { timeout: 20_000 });
  await expect(page.getByText(articleTitle, { exact: true })).toBeVisible();

  await page.getByRole('button', { name: `Delete ${articleTitle}` }).click();
  await page.getByLabel('Type DELETE to confirm').fill('DELETE');
  await page.getByRole('button', { name: 'Delete article' }).click();

  await expect(page.getByText(articleTitle, { exact: true })).toHaveCount(0);
});

test('requires an article title and content', async ({ page }) => {
  await createSignedInBusiness(page);

  await page.goto('/knowledge/new');

  const title = page.getByLabel('Article Title');
  const content = page.getByLabel('Article Content');

  await content.fill('Knowledge article content.');

  await page.getByRole('button', { name: 'Create Article' }).click();

  await expect
    .poll(() =>
      title.evaluate(
        (element) => (element as HTMLInputElement).validity.valueMissing,
      ),
    )
    .toBe(true);

  await title.fill('Validation Knowledge Article');
  await content.fill('');

  await page.getByRole('button', { name: 'Create Article' }).click();

  await expect
    .poll(() =>
      content.evaluate(
        (element) => (element as HTMLTextAreaElement).validity.valueMissing,
      ),
    )
    .toBe(true);

  await expect(page).toHaveURL(/\/knowledge\/new$/);
});
