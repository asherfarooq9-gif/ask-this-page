// Finds which specs an answer talks about, so a visitor can check it against the page.
// It matches words, not meaning: it says "this spec is mentioned", never "this answer is right".
import { product } from './product';

export type SpecLabel = (typeof product.specs)[number][0];

const WORDS: Record<SpecLabel, RegExp> = {
  Capacity: /750 ?ml|\d ?oz\b|\bounces?\b|capacity|millilit/i,
  Material: /steel|\bBPA\b/i,
  Insulation: /vacuum|double[- ]wall|insulat|\b(24|12)[ -]?h/i,
  Weight: /\b380\b|\bweigh/i,
  Size: /27 ?cm|7\.3|\btall\b|\bwide\b|\bheight\b|\bwidth\b/i,
  Cleaning: /dishwasher|\bwash|\bclean/i,
  'Fizzy drinks': /fizzy|\bsoda\b|carbonat|sparkling/i,
  Warranty: /warrant/i,
  Returns: /\breturn|refund/i,
};

export function mentionedSpecs(answer: string): SpecLabel[] {
  // The prompt asks for these words when the page holds no fact.
  if (/(does not|doesn['’]t) say/i.test(answer)) return [];
  return product.specs.map(([label]) => label).filter((label) => WORDS[label].test(answer));
}

export const specId = (label: SpecLabel) => `spec-${label.toLowerCase().replace(' ', '-')}`;
