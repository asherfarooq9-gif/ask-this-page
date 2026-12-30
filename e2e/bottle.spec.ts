import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { ANSWER, chatSection, installFakeWallet } from './fakeWallet';

const angle = async (page: Page) => Number(await page.getByRole('slider').getAttribute('aria-valuenow'));

// Opens the page and gives the angle the bottle rests at, once it is drawn.
async function openBottle(page: Page) {
  await page.goto('/');
  await expect.poll(() => angle(page)).not.toBe(0);
  return angle(page);
}

async function middleOfBottle(page: Page) {
  const box = await page.getByRole('slider').boundingBox();
  if (!box) throw new Error('No bottle');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test('turns with a mouse drag, and rests where a held pointer leaves it', async ({ page }) => {
  const before = await openBottle(page);
  const { x, y } = await middleOfBottle(page);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 90, y, { steps: 5 });
  await expect.poll(() => angle(page)).not.toBe(before);
  await page.waitForTimeout(150);
  const held = await angle(page);
  await page.mouse.up();
  await page.waitForTimeout(150);
  expect(await angle(page)).toBe(held);
  // Letting go ends the drag.
  await page.mouse.move(x, y);
  await page.waitForTimeout(150);
  expect(await angle(page)).toBe(held);
});

test('turns with the arrow keys', async ({ page }) => {
  const before = await openBottle(page);
  await page.getByRole('slider').press('ArrowRight');
  await expect.poll(() => angle(page)).toBe((before + 15) % 360);
});

test('Inside turns the open side to the front', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Vacuum gap')).toBeHidden();
  await page.getByRole('button', { name: 'Inside' }).click();
  await expect(page.getByText('Vacuum gap')).toBeInViewport({ ratio: 1 });
  await page.getByRole('slider').press('ArrowLeft');
  for (let i = 0; i < 11; i += 1) await page.getByRole('slider').press('ArrowLeft');
  await expect(page.getByText('Vacuum gap')).toBeHidden();
});

test.describe('with a finger', () => {
  test.use({ hasTouch: true });
  test.skip(({ browserName }) => browserName !== 'chromium', 'only Chromium lets a test send real touches');

  async function swipe(page: Page, dx: number, dy: number) {
    const { x, y } = await middleOfBottle(page);
    const touch = await page.context().newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 8; i += 1) {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }] });
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  test('a sideways swipe turns the bottle', async ({ page }) => {
    const before = await openBottle(page);
    await swipe(page, 90, 0);
    await expect.poll(() => angle(page)).not.toBe(before);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('an upward swipe still scrolls the page', async ({ page }) => {
    const before = await openBottle(page);
    await swipe(page, 0, -160);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
    expect(await angle(page)).toBe(before);
  });
});

test('without WebGL a still picture shows both views', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  await expect(page.getByRole('img', { name: 'Ripple 750 water bottle, outside' })).toBeVisible();
  await page.getByRole('button', { name: 'Inside' }).click();
  await expect(page.getByRole('img', { name: 'Ripple 750 water bottle, inside' })).toBeVisible();
  await expect(page.getByRole('slider')).toHaveCount(0);
});

test('chat works when the 3D code never arrives', async ({ page }) => {
  let blocked = 0;
  await page.route('**/*.js', async (route) => {
    const response = await route.fetch();
    if (!(await response.text()).includes('WebGLRenderer')) return route.fulfill({ response });
    blocked += 1;
    return route.abort();
  });
  await installFakeWallet(page);
  await page.goto('/');
  await chatSection(page).getByRole('button', { name: 'Will ice last all day?' }).click();
  await expect(chatSection(page).locator('ol').getByText(ANSWER)).toBeVisible();
  await expect(page.getByRole('img', { name: 'Ripple 750 water bottle, inside' })).toBeVisible();
  expect(blocked).toBeGreaterThan(0);
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('the live bottle is accessible in both views', async ({ page }) => {
  // Colours are checked at rest, not halfway through a fade.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('slider')).toBeVisible();
  for (const name of ['Inside', 'Outside']) {
    await page.getByRole('button', { name }).click();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
});
