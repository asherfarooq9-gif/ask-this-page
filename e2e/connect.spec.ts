import { expect, test } from '@playwright/test';
import { ANSWER, announceWallet, chatSection, installFakeWallet } from './fakeWallet';
import type { WalletError } from './fakeWallet';
import type { Page } from '@playwright/test';

// The 3D bottle has its own tests, and drawing it without a graphics chip is slow.
test.use({ launchOptions: ({ browserName }, provide) => provide(browserName === 'chromium' ? { args: ['--disable-3d-apis'] } : {}) });

const CONNECTED = 'Answered by your Fake AI.';

async function connectFromSdkWindow(page: Page) {
  await chatSection(page).getByRole('button', { name: 'Connect your AI' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Continue with AI Wallet' }).click();
}

test('no wallet: explains how to connect', async ({ page }) => {
  await page.goto('/');
  const chat = chatSection(page);
  await expect(chat.getByText('Connect your own AI to start')).toBeVisible();
  await expect(chat.getByRole('link', { name: 'Install AI Wallet (opens a new tab)' })).toHaveAttribute('target', '_blank');
  await expect(chat.getByLabel('Your question')).toHaveCount(0);
});

test('not approved: connects from the SDK window', async ({ page }) => {
  await installFakeWallet(page, { approved: false });
  await page.goto('/');
  await expect(chatSection(page).getByText('AI Wallet found')).toBeVisible();
  await connectFromSdkWindow(page);
  await expect(chatSection(page).getByText(CONNECTED)).toBeVisible();
});

const refusals: { name: string; error: WalletError; message: string }[] = [
  {
    name: 'declined: says it was not approved',
    error: { status: 403, reason: 'declined' },
    message: 'The request was not approved. Connect again when you are ready.',
  },
  {
    name: 'locked: says to unlock',
    error: { status: 403, code: 'wallet_locked' },
    message: 'AI Wallet is locked. Unlock it, then connect again.',
  },
];

for (const { name, error, message } of refusals) {
  test(name, async ({ page }) => {
    await installFakeWallet(page, { approved: false, connectError: error });
    await page.goto('/');
    await connectFromSdkWindow(page);
    await expect(chatSection(page).getByRole('alert')).toHaveText(message);
  });
}

test('wallet arriving late connects without reload', async ({ page }) => {
  await installFakeWallet(page, { announceLate: true });
  await page.goto('/');
  await expect(chatSection(page).getByText('Connect your own AI to start')).toBeVisible();
  await announceWallet(page);
  await expect(chatSection(page).getByText(CONNECTED)).toBeVisible();
});

test('disconnect clears the answers and the draft', async ({ page }) => {
  await installFakeWallet(page);
  await page.goto('/');
  const chat = chatSection(page);
  const answer = chat.locator('ol').getByText(ANSWER);
  await chat.getByRole('button', { name: 'Will ice last all day?' }).click();
  await expect(answer).toBeVisible();
  await chat.getByLabel('Your question').fill('private draft');
  await chat.getByRole('button', { name: 'Disconnect' }).click();
  await expect(chat.getByText('AI Wallet found')).toBeVisible();
  await expect(chat.locator('ol').getByRole('listitem')).toHaveCount(0);
  await expect(chat.getByRole('status')).toHaveText('');

  // Nothing returns for the next person, with or without a reload.
  await connectFromSdkWindow(page);
  await expect(chat.getByLabel('Your question')).toHaveValue('');
  await page.reload();
  await expect(chat.getByText(CONNECTED)).toBeVisible();
  await expect(answer).toHaveCount(0);
});

test('disconnect during an answer clears it too', async ({ page }) => {
  await installFakeWallet(page, { holdAnswer: true });
  await page.goto('/');
  const chat = chatSection(page);
  await chat.getByRole('button', { name: 'Will ice last all day?' }).click();
  await expect(chat.locator('ol').getByText('Partial')).toBeVisible();
  await chat.getByRole('button', { name: 'Disconnect' }).click();
  await expect(chat.getByText('AI Wallet found')).toBeVisible();
  await expect(chat.locator('ol').getByRole('listitem')).toHaveCount(0);
});

test('page does not scroll sideways', async ({ page }) => {
  await page.goto('/');
  await expect(chatSection(page).getByText('Connect your own AI to start')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
