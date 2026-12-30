'use client';

// One conversation, three views of it: the chat, the spec sheet and the bottle.
import { useState } from 'react';
import { useAiChat, useAiConnect } from '@tensorpass/aiconnect-react';
import type { BottleView } from '@/lib/bottle';
import { mentionedSpecs } from '@/lib/evidence';
import { product, systemPrompt } from '@/lib/product';
import { AskChat, MAX_QUESTION } from './AskChat';
import { BottleScene } from './BottleScene';
import { SpecSheet } from './SpecSheet';

export function ProductPage() {
  const { state } = useAiConnect();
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
    <main>
      <div className="relative">
        <BottleScene view={view} onChange={setChosenView} ready={state.status !== 'checking'} />
        <div className="relative px-5 pt-5 pb-10 sm:mx-auto sm:max-w-xl wide:ml-[max(0px,50vw-var(--stage))] wide:mr-0 wide:flex wide:h-(--stage) wide:w-[min(38rem,100vw-var(--stage)*0.82)] wide:max-w-none wide:flex-col wide:pt-[max(2rem,var(--stage)*0.08)] wide:pr-0 wide:pb-8 wide:pl-10 pointer-events-none *:pointer-events-auto">
          <h1 className="font-display text-6xl leading-none font-semibold tracking-[-0.04em] whitespace-nowrap wide:text-[min(7.25rem,(100vw-var(--stage)*0.82)*0.17)]">{product.name}</h1>
          <p className="mt-3 text-lg">
            750 ml, stainless steel, {product.price}.{' '}
            <a href="#specs" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4">Specifications</a>
          </p>
          <p className="text-muted">Your own AI answers from this page.</p>
          <AskChat chat={chat} onAsk={() => setChosenView(null)} />
        </div>
      </div>
      <SpecSheet mentioned={mentioned} />
    </main>
  );
}
