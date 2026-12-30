import { expect, test } from '@playwright/test';
import { mentionedSpecs } from '../src/lib/evidence';
import { chatSection, installFakeWallet } from './fakeWallet';

test('finds the specs an answer mentions', () => {
  expect(mentionedSpecs('Cold drinks stay cold for 24 hours.')).toEqual(['Insulation']);
  expect(mentionedSpecs('It is 27 cm tall and holds 750 ml.')).toEqual(['Capacity', 'Size']);
  expect(mentionedSpecs('Hand wash it. The lid is dishwasher safe.')).toEqual(['Cleaning']);
  // The product name holds a number that is no capacity claim.
  expect(mentionedSpecs('The Ripple 750 costs $28.')).toEqual([]);
  expect(mentionedSpecs('The page does not say if the steel is recycled.')).toEqual([]);
});

test('an answer links to its spec and opens the bottle', async ({ page }) => {
  await installFakeWallet(page);
  await page.goto('/');
  await expect(page.getByRole('img', { name: 'Ripple 750 water bottle, outside' })).toBeVisible();
  await chatSection(page).getByRole('button', { name: 'Will ice last all day?' }).click();
  await expect(page.getByRole('img', { name: 'Ripple 750 water bottle, inside' })).toBeVisible();
  await chatSection(page).getByRole('button', { name: 'Insulation' }).click();
  await expect(page.locator('#spec-insulation')).toBeFocused();
  await expect(page.locator('#spec-insulation')).toBeInViewport();
});

test('visitor can look inside the bottle without a wallet', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Inside' }).click();
  await expect(page.getByRole('img', { name: 'Ripple 750 water bottle, inside' })).toBeVisible();
  await page.getByRole('button', { name: 'Outside' }).click();
  await expect(page.getByRole('img', { name: 'Ripple 750 water bottle, outside' })).toBeVisible();
});
