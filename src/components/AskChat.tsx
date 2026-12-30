'use client';

import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useAiChat, useAiConnect } from '@tensorpass/aiconnect-react';
import { product, suggestions, systemPrompt } from '@/lib/product';
import { ConnectCard } from './ConnectCard';

const MAX_QUESTION = 500;

export function AskChat() {
  const { client, state } = useAiConnect();
  // The hook keeps the conversation, streams answers and runs the SDK's guards.
  const { turns, send, stop, reset, dropFailedTurn, busy, error, answering, free } = useAiChat({
    system: systemPrompt,
    guards: { scope: `the ${product.name} water bottle`, maxInputLength: MAX_QUESTION },
  });
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const lastTurn = turns.at(-1);

  const ask = (question: string) => {
    if (!question.trim() || busy || !answering) return;
    setDraft('');
    void send(question.trim());
    // The clicked button is about to disappear, so keep keyboard users in the form.
    inputRef.current?.focus();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    ask(draft);
  };

  const retry = (question: string) => {
    dropFailedTurn();
    void send(question);
    inputRef.current?.focus();
  };

  const stopAnswer = () => {
    stop();
    inputRef.current?.focus();
  };

  // The next person at this screen must not see the chat.
  const disconnect = () => {
    reset();
    setDraft('');
    // Also signs out of a web account, such as OpenRouter.
    void client.disconnect();
  };

  return (
    <section aria-label="Ask about this page" className="rounded-2xl bg-ice p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 className="font-display text-2xl font-bold text-deep">Ask about this page</h2>
        {state.status === 'connected' && (
          <p className="text-sm text-muted">
            Answered by your {state.providerName}.{' '}
            <button
              type="button"
              className="min-h-11 underline"
              onClick={disconnect}
            >
              Disconnect
            </button>
          </p>
        )}
        {free?.left ? <p className="text-sm text-muted">Free answers left: {free.left}</p> : null}
      </div>

      {/* Announces each answer once. A live list would read every streamed piece. */}
      <p role="status" className="sr-only">{busy ? 'Writing an answer' : lastTurn?.answer}</p>

      <ol className="mt-4 space-y-4">
        {turns.map((turn, index) => {
          const last = index === turns.length - 1;
          return (
            <li key={index} className="space-y-2">
              <p className="ml-auto w-fit max-w-[85%] rounded-2xl bg-deep px-4 py-2 text-white">
                <span className="sr-only">You asked: </span>
                {turn.question}
              </p>
              {(turn.answer || (busy && last)) && (
                <p className="w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-2xl bg-white px-4 py-2">
                  {turn.answer || 'Thinking…'}
                </p>
              )}
              {turn.stopped && <p className="text-sm text-muted">Stopped.</p>}
              {turn.failed && last && !busy && answering && (
                <button type="button" className="min-h-11 text-sm underline" onClick={() => retry(turn.question)}>
                  Try again
                </button>
              )}
            </li>
          );
        })}
      </ol>

      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-800">{error}</p>}

      {answering || busy ? (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            {turns.length === 0 && suggestions.map((question) => (
              <button
                key={question}
                type="button"
                className="rounded-full border border-water/40 min-h-11 bg-white px-4 text-sm text-deep transition-colors hover:border-water"
                onClick={() => ask(question)}
              >
                {question}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className="mt-3 flex gap-2">
            <input
              ref={inputRef}
              aria-label="Your question"
              placeholder="Ask a question"
              maxLength={MAX_QUESTION}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              // 16px text stops iOS zooming on focus.
              className="min-w-0 flex-1 rounded-full border border-water/40 bg-white px-5 py-3 text-base placeholder:text-muted"
            />
            {/* Keys keep two separate buttons. Reusing one lets a Stop click submit the draft. */}
            {busy ? (
              <button key="stop" type="button" onClick={stopAnswer} className="rounded-full border border-deep bg-white px-5 py-3">Stop</button>
            ) : (
              <button key="ask" type="submit" disabled={!draft.trim()} className="rounded-full bg-deep px-6 py-3 font-semibold text-white disabled:opacity-50">
                Ask
              </button>
            )}
          </form>
          {turns.length > 0 && !busy && (
            <button type="button" onClick={reset} className="mt-1 min-h-11 text-sm text-muted underline">New chat</button>
          )}
        </>
      ) : (
        <ConnectCard />
      )}
      <p className="mt-3 text-xs text-muted">AI can make mistakes. Check the specifications below.</p>
    </section>
  );
}
