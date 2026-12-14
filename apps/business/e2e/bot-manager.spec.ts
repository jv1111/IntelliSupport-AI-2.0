import { expect, test, type Page } from '@playwright/test';

async function createSignedInBusiness(page: Page) {
  const suffix = Date.now();
  const username = `bot-manager-validation-e2e-${suffix}`;
  const storeName = `Bot Manager Validation Store ${suffix}`;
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
  const productName = `Bot Manager Product ${suffix}`;

  await page.goto('/products/new');
  await page.getByLabel('Product Name').fill(productName);
  await page.getByLabel('Model / SKU').fill(`BOT-${suffix}`);
  await page
    .getByLabel('Description')
    .fill('A product created for Bot Manager E2E testing.');

  await page.getByRole('button', { name: 'Create Product' }).click();

  await expect(page).toHaveURL(/\/products$/, { timeout: 20_000 });
  await expect(
    page.getByRole('heading', { name: productName }),
  ).toBeVisible();

  return productName;
}

test('seller can manage bot settings and instant chat reply CRUD', async ({
  page,
}) => {
  const suffix = await createSignedInBusiness(page);
  const productName = await createProduct(page, suffix);

  await page.goto('/bot-manager');

  const enableAiAssistant = page.getByRole('button', {
    name: 'Enable AI Support Assistant',
  });

  await expect(enableAiAssistant).toHaveAttribute('aria-pressed', 'false');
  await enableAiAssistant.click();

  await expect(
    page.getByRole('button', { name: 'Disable AI Support Assistant' }),
  ).toHaveAttribute('aria-pressed', 'true');

  const enableInstantChatReply = page.getByRole('button', {
    name: 'Enable Instant Chat Reply',
  });

  await expect(enableInstantChatReply).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await enableInstantChatReply.click();

  await expect(
    page.getByRole('button', { name: 'Disable Instant Chat Reply' }),
  ).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Add Instant Chat Reply' }).click();

  await expect(page).toHaveURL(/\/bot-manager\/editor$/);

  const question = 'Where can I check my order status?';
  const answer = 'You can check your order status using your tracking number.';
  const updatedQuestion = 'How can I track my order?';
  const updatedAnswer =
    'Visit the order tracking page and enter your tracking number.';

  await page
    .getByLabel('Message / Customer Question 1')
    .fill(question);
  await page.getByLabel('Automatic Answer 1').fill(answer);

  await page.getByRole('button', { name: 'Save & Create Reply' }).click();

  await expect(page).toHaveURL(/\/bot-manager$/, { timeout: 20_000 });

  const repliesRegion = page.getByRole('region', {
    name: 'Product instant chat replies',
  });

  await expect(
    repliesRegion.getByText(productName, { exact: true }),
  ).toBeVisible();
  await expect(repliesRegion.getByText('1 messages')).toBeVisible();

  await repliesRegion
    .getByRole('button', { name: `Edit ${productName}` })
    .click();

  await expect(page).toHaveURL(/\/bot-manager\/editor\?configurationId=/);

  await expect(
    page.getByLabel('Message / Customer Question 1'),
  ).toHaveValue(question);
  await expect(page.getByLabel('Automatic Answer 1')).toHaveValue(answer);

  await page
    .getByLabel('Message / Customer Question 1')
    .fill(updatedQuestion);
  await page.getByLabel('Automatic Answer 1').fill(updatedAnswer);

  await page.getByRole('button', { name: 'Save & Create Reply' }).click();

  await expect(page).toHaveURL(/\/bot-manager$/, { timeout: 20_000 });

  await page
    .getByRole('region', { name: 'Product instant chat replies' })
    .getByRole('button', { name: `Edit ${productName}` })
    .click();

  await expect(
    page.getByLabel('Message / Customer Question 1'),
  ).toHaveValue(updatedQuestion);
  await expect(page.getByLabel('Automatic Answer 1')).toHaveValue(
    updatedAnswer,
  );

  await page.getByRole('button', { name: 'Back to Bot Manager' }).click();

  await expect(page).toHaveURL(/\/bot-manager$/);

  const updatedRepliesRegion = page.getByRole('region', {
    name: 'Product instant chat replies',
  });

  await updatedRepliesRegion
    .getByRole('button', { name: `Delete ${productName}` })
    .click();

  await expect(page.getByRole('dialog')).toBeVisible();

  await page.getByLabel('Type DELETE to confirm').fill('DELETE');
  await page.getByRole('button', { name: 'Delete replies' }).click();

  await expect(
    updatedRepliesRegion.getByText(productName, { exact: true }),
  ).toHaveCount(0);

  await expect(
    page.getByText('No instant chat replies configured yet.', {
      exact: true,
    }),
  ).toBeVisible();

  await page.reload();

  await expect(
    page.getByRole('button', { name: 'Disable AI Support Assistant' }),
  ).toHaveAttribute('aria-pressed', 'true');

  await expect(
    page.getByRole('button', { name: 'Disable Instant Chat Reply' }),
  ).toHaveAttribute('aria-pressed', 'true');
});
