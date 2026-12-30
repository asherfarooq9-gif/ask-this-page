'use client';

// One conversation, three views of it: the chat, the spec sheet and the bottle.
import { useState } from 'react';
import { useAiChat } from '@tensorpass/aiconnect-react';
import { mentionedSpecs } from '@/lib/evidence';
import { product, systemPrompt } from '@/lib/product';
import { AskChat, MAX_QUESTION } from './AskChat';
import { BottleStage } from './BottleStage';
import type { BottleView } from './BottleStage';
import { SpecSheet } from './SpecSheet';

export function ProductPage() {
  // The hook keeps the conversation, streams answers and runs the SDK's guards.
  const chat = useAiChat({
    system: systemPrompt,
    guards: { scope: `the ${product.name} water bottle`, maxInputLength: MAX_QUESTION },
  });
  // The visitor's own choice wins until the next question.
  const [chosenView, setChosenView] = useState<BottleView | null>(null);
  const mentioned = mentionedSpecs(chat.turns.at(-1)?.answer ?? '');
  const view = chosenView ?? (mentioned.includes('Insulation') ? 'inside' : 'outside');

  return (
    <main className="mx-auto grid max-w-[90rem] grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-6 px-4 py-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_25rem] lg:py-8 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_26rem] xl:grid-rows-[auto_1fr] 2xl:min-h-dvh 2xl:content-center 2xl:grid-rows-[auto_auto]">
      <header className="xl:col-span-2">
        <h1 className="font-display text-[2.625rem] leading-[1.04] font-semibold tracking-[-0.035em] text-balance sm:text-6xl">
          Questions? Ask the page.
        </h1>
        <p className="mt-3 text-base text-pretty text-muted sm:text-lg">
          <strong className="font-semibold text-ink">{product.name}, {product.price}.</strong>{' '}
          Your own AI answers from the facts below.
        </p>
      </header>

      <BottleStage view={view} onChange={setChosenView} />

      <div className="lg:col-start-2 lg:row-span-3 lg:row-start-1 xl:col-start-3 xl:row-[1/span_2]">
        <AskChat chat={chat} onAsk={() => setChosenView(null)} />
      </div>

      <SpecSheet mentioned={mentioned} />
    </main>
  );
}
