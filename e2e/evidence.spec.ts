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

test('finds facts in the page’s own words', () => {
  expect(mentionedSpecs('2 years against manufacturing defects.')).toEqual(['Warranty']);
  expect(mentionedSpecs('It is covered for two years.')).toEqual(['Warranty']);
  expect(mentionedSpecs('Free within 30 days, unused.')).toEqual(['Returns']);
  expect(mentionedSpecs('Not recommended. Pressure can build up.')).toEqual(['Fizzy drinks']);
});

test('similar words are not taken for facts', () => {
  expect(mentionedSpecs('It should last 2 years.')).toEqual([]);
  expect(mentionedSpecs('It ships within 30 days.')).toEqual([]);
  expect(mentionedSpecs('That is not recommended.')).toEqual([]);
  expect(mentionedSpecs('Press the lid down under pressure.')).toEqual([]);
});

test('a missing fact hides only its own claim', () => {
  expect(mentionedSpecs('It weighs 380 g. The page does not say if the lid is dishwasher safe.')).toEqual(['Weight']);
  expect(mentionedSpecs('The page doesn’t say if soda is safe, but it is 27 cm tall.')).toEqual(['Size']);
  expect(mentionedSpecs('It is 7.3 cm wide, but the page does not say if it fits a car.')).toEqual(['Size']);
  expect(mentionedSpecs('It is made of steel and the page does not say who offers refunds.')).toEqual(['Material']);
  expect(mentionedSpecs('Although the page does not say if soda is safe, the lid is BPA-free.')).toEqual(['Material']);
  // The question and its missing answer are one claim.
  expect(mentionedSpecs('Dishwasher safe? The page does not say.')).toEqual([]);
  expect(mentionedSpecs('The page does not say if it is dishwasher safe, insulated or steel.')).toEqual([]);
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
