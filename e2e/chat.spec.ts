import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import {
  ANSWER, chatCount, chatSection, installFakeWallet, releaseAnswer, sentSystemPrompt,
} from './fakeWallet';
import type { FakeWalletOptions } from './fakeWallet';

const SUGGESTION = 'Will ice last all day?';

async function openChat(page: Page, options?: FakeWalletOptions) {
  await installFakeWallet(page, options);
  await page.goto('/');
  const chat = chatSection(page);
  const input = chat.getByLabel('Your question');
  await expect(input).toBeVisible();
  // The hidden status line repeats each answer, so look in the list only.
  const answers = chat.locator('ol');
  return { chat, input, answers };
}

test('answers a suggested question from page facts', async ({ page }) => {
  const { chat, input, answers } = await openChat(page);
  await chat.getByRole('button', { name: SUGGESTION }).click();
  await expect(answers.getByText(ANSWER)).toBeVisible();
  expect(await sentSystemPrompt(page)).toContain('750 ml (25 oz)');
  await expect(input).toBeFocused();
});

test('Stop keeps the next draft unsent', async ({ page }) => {
  const { chat, input, answers } = await openChat(page, { holdAnswer: true });
  await chat.getByRole('button', { name: SUGGESTION }).click();
  await expect(answers.getByText('Partial')).toBeVisible();
  await input.fill('my next draft');
  await chat.getByRole('button', { name: 'Stop' }).click();
  await expect(answers.getByText('Stopped.')).toBeVisible();
  await expect(input).toHaveValue('my next draft');
  await expect(input).toBeFocused();
  expect(await chatCount(page)).toBe(1);
});

test('Enter during an answer sends nothing', async ({ page }) => {
  const { chat, input, answers } = await openChat(page, { holdAnswer: true });
  await chat.getByRole('button', { name: SUGGESTION }).click();
  await expect(answers.getByText('Partial')).toBeVisible();
  await input.fill('too early');
  await input.press('Enter');
  await releaseAnswer(page);
  await expect(answers.getByText(ANSWER)).toBeVisible();
  await expect(input).toHaveValue('too early');
  expect(await chatCount(page)).toBe(1);
});

test('spaces alone cannot be sent', async ({ page }) => {
  const { chat, input, answers } = await openChat(page);
  await input.fill('   ');
  await expect(chat.getByRole('button', { name: 'Ask', exact: true })).toBeDisabled();
  await input.press('Enter');
  await expect(answers.getByRole('listitem')).toHaveCount(0);
  expect(await chatCount(page)).toBe(0);
});

test('usage limit shows an error, then retry works', async ({ page }) => {
  const { chat, answers } = await openChat(page, { firstChatError: { status: 429, code: 'account_limit' } });
  await chat.getByRole('button', { name: SUGGESTION }).click();
  await expect(chat.getByRole('alert')).toContainText('usage limit');
  await chat.getByRole('button', { name: 'Try again' }).click();
  await expect(answers.getByText(ANSWER)).toBeVisible();
  await expect(chat.getByRole('alert')).toHaveCount(0);
});

test('conversation survives a reload', async ({ page }) => {
  const { chat, answers } = await openChat(page);
  await chat.getByRole('button', { name: SUGGESTION }).click();
  await expect(answers.getByText(ANSWER)).toBeVisible();
  await page.reload();
  await expect(answers.getByText(ANSWER)).toBeVisible();
  // Restored from the tab, not asked again.
  expect(await chatCount(page)).toBe(0);
});

test('New chat clears the conversation', async ({ page }) => {
  const { chat, answers } = await openChat(page);
  await chat.getByRole('button', { name: SUGGESTION }).click();
  await expect(answers.getByText(ANSWER)).toBeVisible();
  await chat.getByRole('button', { name: 'New chat' }).click();
  await expect(answers.getByText(ANSWER)).toHaveCount(0);
  await expect(chat.getByRole('button', { name: SUGGESTION })).toBeVisible();
});

test('no accessibility violations', async ({ page }) => {
  const violations = async () => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    return violations;
  };

  await page.goto('/');
  await expect(chatSection(page).getByText('Connect your own AI to start')).toBeVisible();
  expect(await violations()).toEqual([]);

  const { chat, answers } = await openChat(page);
  await chat.getByRole('button', { name: SUGGESTION }).click();
  await expect(answers.getByText(ANSWER)).toBeVisible();
  expect(await violations()).toEqual([]);
});

test('every control is at least 44 pixels tall', async ({ page }) => {
  const smallControls = (section: Locator) => section.locator('a, button, input').evaluateAll((controls) => controls
    .filter((control) => control.getBoundingClientRect().height < 44)
    .map((control) => control.textContent || control.getAttribute('aria-label')));

  await page.goto('/');
  await expect(chatSection(page).getByText('Connect your own AI to start')).toBeVisible();
  expect(await smallControls(chatSection(page))).toEqual([]);

  const { chat } = await openChat(page, { firstChatError: { status: 429, code: 'account_limit' } });
  expect(await smallControls(chat)).toEqual([]);
  await chat.getByRole('button', { name: SUGGESTION }).click();
  await expect(chat.getByRole('button', { name: 'Try again' })).toBeVisible();
  expect(await smallControls(chat)).toEqual([]);
});
