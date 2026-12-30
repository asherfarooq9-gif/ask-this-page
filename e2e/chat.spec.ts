import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import {
  ANSWER, changeLink, chatCount, chatSection, failNextChat, installFakeWallet, releaseAnswer, sentSystemPrompt, streamPiece,
} from './fakeWallet';
import type { FakeWalletOptions } from './fakeWallet';

// The 3D bottle has its own tests, and drawing it without a graphics chip is slow.
test.use({ launchOptions: ({ browserName }, provide) => provide(browserName === 'chromium' ? { args: ['--disable-3d-apis'] } : {}) });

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

test('New chat clears the unsent draft', async ({ page }) => {
  const { chat, input, answers } = await openChat(page);
  await chat.getByRole('button', { name: SUGGESTION }).click();
  await expect(answers.getByText(ANSWER)).toBeVisible();
  await input.fill('half a question');
  await chat.getByRole('button', { name: 'New chat' }).click();
  await expect(input).toHaveValue('');
});

test('disconnecting inside the wallet clears the draft', async ({ page }) => {
  const { input } = await openChat(page);
  await input.fill('private draft');
  await changeLink(page, { connected: false });
  await expect(input).toHaveCount(0);
  await changeLink(page, { connected: true, providerName: 'Fake AI', model: 'fake' });
  await expect(input).toHaveValue('');
});

test('switching account inside the wallet clears the draft', async ({ page }) => {
  const { chat, input } = await openChat(page);
  await input.fill('private draft');
  await changeLink(page, { connected: true, providerName: 'Other AI', model: 'fake' });
  await expect(chat.getByText('Answered by your Other AI.')).toBeVisible();
  await expect(input).toHaveValue('');
});

test('the same account refreshing its connection keeps the draft', async ({ page }) => {
  const { chat, input } = await openChat(page);
  await input.fill('my draft');
  await changeLink(page, { connected: true, providerName: 'Fake AI', model: 'newer' });
  await expect(chat.getByText('Answered by your Fake AI.')).toBeVisible();
  await expect(input).toHaveValue('my draft');
});

test('streaming follows the reader only at the bottom', async ({ page }) => {
  // On a phone the page scrolls, not the conversation.
  test.skip((page.viewportSize()?.width ?? 0) < 1024, 'the conversation scrolls on wide screens only');
  const { chat, answers } = await openChat(page, { holdAnswer: true });
  const list = chat.getByRole('group', { name: 'Conversation' });
  const top = () => list.evaluate((node) => node.scrollTop);
  const fromBottom = () => list.evaluate((node) => node.scrollHeight - node.scrollTop - node.clientHeight);

  await chat.getByRole('button', { name: SUGGESTION }).click();
  await expect(answers.getByText('Partial')).toBeVisible();
  await streamPiece(page, `${'line\n'.repeat(60)}first end`);
  await expect(answers.getByText('first end')).toBeVisible();
  await expect.poll(fromBottom).toBeLessThan(2);

  await list.hover();
  await page.mouse.wheel(0, -400);
  await expect.poll(fromBottom).toBeGreaterThan(300);
  // Let the wheel finish, so a later move can only come from the page.
  await page.waitForTimeout(300);
  const reading = await top();
  await streamPiece(page, `${'more\n'.repeat(20)}second end`);
  await expect(answers.getByText('second end')).toBeAttached();
  await page.waitForTimeout(100);
  expect(await top()).toBe(reading);

  await page.mouse.wheel(0, 5000);
  await expect.poll(fromBottom).toBeLessThan(2);
  await streamPiece(page, `${'last\n'.repeat(20)}third end`);
  await expect(answers.getByText('third end')).toBeAttached();
  await expect.poll(fromBottom).toBeLessThan(2);
});

test('Try again shows the new answer to a reader who scrolled up', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1024, 'the conversation scrolls on wide screens only');
  const { chat, input, answers } = await openChat(page, { holdAnswer: true });
  const list = chat.getByRole('group', { name: 'Conversation' });
  await chat.getByRole('button', { name: SUGGESTION }).click();
  await expect(answers.getByText('Partial')).toBeVisible();
  await streamPiece(page, 'line\n'.repeat(60));
  await chat.getByRole('button', { name: 'Stop' }).click();
  await failNextChat(page, { status: 429, code: 'account_limit' });
  await input.fill('Another question');
  await input.press('Enter');
  await expect(chat.getByRole('button', { name: 'Try again' })).toBeVisible();
  await list.hover();
  await page.mouse.wheel(0, -400);
  await page.waitForTimeout(300);
  await chat.getByRole('button', { name: 'Try again' }).click();
  await expect(answers.getByText('Another question')).toBeInViewport();
});

for (const [name, kept] of [
  ['last free answer used', { left: 0 }],
  ['free answers ended', { left: 0, ended: 'free_used', until: Date.now() + 3_600_000 }],
] as const) {
  test(`${name}: shows zero left`, async ({ page }) => {
    // The SDK gives free answers only with a site key and in a browser no program drives.
    await page.addInitScript((record) => {
      Object.defineProperty(navigator, 'webdriver', { get: () => false });
      Object.defineProperty(navigator, 'userAgentData', { get: () => undefined });
      Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 Chrome/140.0.0.0' });
      localStorage.setItem('aiconnect:free-answers', JSON.stringify({ siteKey: 'test-key', ...record }));
    }, kept);
    // Nothing may leave this machine. The key goes into the built script, since the build has none.
    await page.route((url) => url.hostname !== 'localhost', (route) => route.abort());
    await page.route('**/*.js', async (route) => {
      const response = await route.fetch();
      const script = await response.text();
      await route.fulfill({ response, body: script.replace(/signInCallback:\s*["']\/aiconnect\/callback["']/, '$&,siteKey:"test-key"') });
    });
    await page.goto('/');
    await expect(chatSection(page).getByText('Free answers left: 0')).toBeVisible();
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  });
}

test('no accessibility violations', async ({ page }) => {
  // Colours are checked at rest, not halfway through a fade.
  await page.emulateMedia({ reducedMotion: 'reduce' });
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
