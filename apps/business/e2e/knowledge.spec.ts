import { expect, test, type Page } from '@playwright/test';

async function createSignedInBusiness(page: Page) {
  const suffix = Date.now();
  const username = `knowledge-validation-e2e-${suffix}`;
  const storeName = `Knowledge Validation Store ${suffix}`;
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

async function createKnowledgeArticle(page: Page) {
  const suffix = await createSignedInBusiness(page);
  const articleTitle = `Test Knowledge Article ${suffix}`;

  await page.goto('/knowledge/new');
  await page.getByLabel('Article Title').fill(articleTitle);
  await page.getByLabel('Topic').fill('Troubleshooting');
  await page
    .getByLabel('Article Content')
    .fill('A knowledge article created by Playwright.');

  await page.getByRole('button', { name: 'Create Article' }).click();

  await expect(page).toHaveURL(/\/knowledge$/, { timeout: 20_000 });
  await expect(
    page.getByRole('region', {
      name: 'Generic / Store Policy articles',
    }),
  ).toBeVisible();
  await expect(page.getByText(articleTitle, { exact: true })).toBeVisible();

  return { suffix, articleTitle };
}

test('seller can create a knowledge article', async ({ page }) => {
  await createKnowledgeArticle(page);
});

test('seller can edit a knowledge article', async ({ page }) => {
  const { suffix, articleTitle } = await createKnowledgeArticle(page);
  const updatedTitle = `Updated Knowledge Article ${suffix}`;

  await page.getByRole('button', { name: `Edit ${articleTitle}` }).click();

  await expect(page).toHaveURL(/\/knowledge\/[^/]+\/edit$/);

  const title = page.locator('input[name="title"]:visible');
  await expect(title).toBeVisible();
  await title.fill(updatedTitle);

  await page
    .locator('input[name="topic"]:visible')
    .fill('Updated Troubleshooting');
  await page
    .locator('textarea[name="content"]:visible')
    .fill('Updated knowledge article content by Playwright.');

  await page.getByRole('button', { name: 'Save Changes' }).click();

  await expect(page).toHaveURL(/\/knowledge$/, { timeout: 20_000 });
  const articleGroup = page.getByRole('region', {
    name: 'Generic / Store Policy articles',
  });

  await expect(
    articleGroup.getByText(updatedTitle, { exact: true }),
  ).toBeVisible();
  await expect(
    articleGroup.getByText(articleTitle, { exact: true }),
  ).toHaveCount(0);
});

test('seller can delete a knowledge article', async ({ page }) => {
  const { articleTitle } = await createKnowledgeArticle(page);

  await page.getByRole('button', { name: `Delete ${articleTitle}` }).click();

  await expect(page.getByRole('dialog')).toBeVisible();

  await page.getByLabel('Type DELETE to confirm').fill('DELETE');
  await page.getByRole('button', { name: 'Delete article' }).click();

  await expect(page.getByText(articleTitle, { exact: true })).toHaveCount(0);
});
