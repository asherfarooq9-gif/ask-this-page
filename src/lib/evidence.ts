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
  'Fizzy drinks': /fizzy|\bsoda\b|carbonat|sparkling|pressure (can|could|may|might) build/i,
  Warranty: /warrant|manufacturing defect|\bcovered\b.*\b(2|two)[ -]years?\b/i,
  Returns: /\breturn|refund|\bfree within (30|thirty) days\b/i,
};

// The prompt asks for these words when the page holds no fact.
const NOT_ON_PAGE = /(does not|doesn['’]t) say/i;
// "Although the page does not say X, the lid is Y" opens with the missing part.
const OPENING_GAP = /^(although|though|while)\b[^,]*(does not|doesn['’]t) say[^,]*,/i;
// A question stays with its answer, so "?" ends nothing.
const SENTENCE_END = /[.!;]\s+|\n+/;
// Words that join a new claim to the one before.
const CLAIM_JOIN = /,?\s+(?:but|however|although|though)\s+|,?\s+and\s+(?=(?:the page|it) (?:does not|doesn['’]t) say)/i;

export function mentionedSpecs(answer: string): SpecLabel[] {
  const claims = answer
    .split(SENTENCE_END)
    .flatMap((sentence) => sentence.replace(OPENING_GAP, '').split(CLAIM_JOIN))
    .filter((claim) => !NOT_ON_PAGE.test(claim));
  return product.specs.map(([label]) => label).filter((label) => claims.some((claim) => WORDS[label].test(claim)));
}

export const specId = (label: SpecLabel) => `spec-${label.toLowerCase().replace(' ', '-')}`;
