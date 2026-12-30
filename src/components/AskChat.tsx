'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent, UIEvent } from 'react';
import { useAiConnect } from '@tensorpass/aiconnect-react';
import type { ConnectionState } from '@tensorpass/aiconnect';
import type { useAiChat } from '@tensorpass/aiconnect-react';
import { mentionedSpecs, specId } from '@/lib/evidence';
import type { SpecLabel } from '@/lib/evidence';
import { suggestions } from '@/lib/product';
import { ConnectCard } from './ConnectCard';

export const MAX_QUESTION = 500;

// How close to the end, in pixels, still counts as reading the newest words.
const NEAR_BOTTOM = 48;

type Connected = Extract<ConnectionState, { status: 'connected' }>;

// Whether the account that was connected left or was replaced. A check, a sign-in or an error in between tells
// nothing yet, so the draft waits for the state that follows.
function accountLeft(before: Connected, next: ConnectionState): boolean {
  if (next.status === 'connected') {
    return next.providerName !== before.providerName
      || next.account !== before.account
      || next.signInId !== before.signInId;
  }
  return next.status === 'disconnected' || next.status === 'noWallet';
}

interface AskChatProps {
  chat: ReturnType<typeof useAiChat>;
  onAsk: () => void;
}

export function AskChat({ chat, onAsk }: AskChatProps) {
  const { client, state } = useAiConnect();
  const { turns, send, stop, reset, dropFailedTurn, busy, error, answering, free } = chat;
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const lastTurn = turns.at(-1);
  const canRetry = Boolean(lastTurn?.failed) && !busy && answering;

  // On wide screens the conversation scrolls inside its panel, so follow the newest words.
  // Scrolling up to read stops that, and coming back to the end starts it again.
  const followRef = useRef(true);
  const lastTopRef = useRef(0);
  useEffect(() => {
    if (followRef.current) listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [turns]);

  const trackReading = (event: UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
    if (scrollHeight - scrollTop - clientHeight <= NEAR_BOTTOM) followRef.current = true;
    // Only a move up is the visitor's: new words also grow the distance to the end.
    else if (scrollTop < lastTopRef.current) followRef.current = false;
    lastTopRef.current = scrollTop;
  };

  // The SDK clears the conversation when a web sign-in ends. The draft is ours to clear, for the wallet too.
  const connectedRef = useRef<Connected | null>(null);
  useLayoutEffect(() => {
    const follow = (next: ConnectionState) => {
      if (connectedRef.current && accountLeft(connectedRef.current, next)) {
        connectedRef.current = null;
        setDraft('');
      }
      if (next.status === 'connected') connectedRef.current = next;
    };
    follow(client.state);
    return client.subscribe(follow);
  }, [client]);

  const ask = (question: string) => {
    if (!question.trim() || busy || !answering) return;
    setDraft('');
    // The visitor's own new question is always shown.
    followRef.current = true;
    onAsk();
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

  const newChat = () => {
    reset();
    setDraft('');
  };

  // The next person at this screen must not see the chat.
  const disconnect = () => {
    newChat();
    // Also signs out of a web account, such as OpenRouter.
    void client.disconnect();
  };

  return (
    <section
      aria-labelledby="chat-title"
      className={`flex flex-col rounded-panel bg-white p-5 shadow-[0_1px_2px_rgb(21_25_26/0.06),0_12px_32px_-12px_rgb(21_25_26/0.14)] sm:p-6 lg:sticky lg:top-8 ${
        // Room for a conversation, once there is one.
        turns.length > 0 ? 'lg:h-[min(46rem,calc(100dvh-4rem))]' : ''
      }`}
    >
      <h2 id="chat-title" className="font-display text-xl font-semibold tracking-tight">Chat with your AI</h2>
      {state.status === 'connected' && (
        <p className="text-sm text-muted">
          Answered by your {state.providerName}.{' '}
          <button type="button" className={TEXT_BUTTON} onClick={disconnect}>Disconnect</button>
        </p>
      )}
      {free?.left != null && <p className="text-sm text-muted">Free answers left: {free.left}</p>}

      {/* Announces each answer once. A live list would read every streamed piece. */}
      <p role="status" className="sr-only">{busy ? 'Writing an answer' : lastTurn?.answer}</p>

      {/* Focusable, so a keyboard can scroll it. */}
      <div
        ref={listRef}
        onScroll={trackReading}
        role="group"
        aria-label="Conversation"
        tabIndex={turns.length > 0 ? 0 : undefined}
        className={turns.length > 0 ? '-mx-2 min-h-0 px-2 lg:flex-1 lg:overflow-y-auto' : ''}
      >
        <ol className={turns.length > 0 ? 'space-y-6 py-3' : ''}>
          {turns.map((turn, index) => {
            const last = index === turns.length - 1;
            const finished = !(busy && last);
            return (
              <li key={index}>
                <p className="ml-auto w-fit max-w-[85%] wrap-anywhere rounded-xl rounded-br-sm bg-teal px-3.5 py-2 text-white">
                  <span className="sr-only">You asked: </span>
                  {turn.question}
                </p>
                {(turn.answer || !finished) && (
                  <p className="mt-3 whitespace-pre-wrap wrap-anywhere leading-relaxed">{turn.answer || 'Thinking…'}</p>
                )}
                {turn.stopped && <p className="mt-1 text-sm text-muted">Stopped.</p>}
                {finished && <Evidence labels={mentionedSpecs(turn.answer)} />}
              </li>
            );
          })}
        </ol>
      </div>

      {(error || canRetry) && (
        <div className="mb-3 rounded-control bg-[#fbeceb] px-4 py-2 text-sm text-[#8c1d18]">
          {error && <p role="alert" className="py-1">{error}</p>}
          {canRetry && lastTurn && (
            <button type="button" className={TEXT_BUTTON} onClick={() => retry(lastTurn.question)}>Try again</button>
          )}
        </div>
      )}

      {answering || busy ? (
        <div className="lg:mt-auto">
          {turns.length === 0 && (
            <ul className="divide-y divide-line">
              {suggestions.map((question) => (
                <li key={question}>
                  <button
                    type="button"
                    className="min-h-12 w-full text-left font-medium text-teal transition-colors duration-150 hover:text-ink"
                    onClick={() => ask(question)}
                  >
                    {question}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={submit} className="mt-3 flex gap-2">
            <input
              ref={inputRef}
              aria-label="Your question"
              placeholder="Ask a question"
              maxLength={MAX_QUESTION}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              // 16px text stops iOS zooming on focus.
              className="h-12 min-w-0 flex-1 rounded-control border border-[#8b9598] bg-white px-4 text-base placeholder:text-muted"
            />
            {/* Keys keep two separate buttons. Reusing one lets a Stop click submit the draft. */}
            {busy ? (
              <button key="stop" type="button" onClick={stopAnswer} className={`${BUTTON} border border-[#8b9598] hover:bg-paper`}>Stop</button>
            ) : (
              <button key="ask" type="submit" disabled={!draft.trim()} className={`${BUTTON} bg-teal text-white hover:bg-teal-hover disabled:bg-line disabled:text-muted`}>
                Ask
              </button>
            )}
          </form>
          {turns.length > 0 && !busy && (
            <button type="button" onClick={newChat} className={`${TEXT_BUTTON} text-sm text-muted`}>New chat</button>
          )}
        </div>
      ) : (
        <ConnectCard />
      )}
      <p className="mt-2 text-xs text-muted">AI can make mistakes. Check answers against the specifications.</p>
    </section>
  );
}

const BUTTON = 'h-12 rounded-control px-5 font-medium transition duration-100 active:scale-[0.98]';
const TEXT_BUTTON = 'min-h-11 font-medium underline decoration-1 underline-offset-4 hover:decoration-2';

// Takes the visitor from an answer to the facts it mentions.
function Evidence({ labels }: { labels: SpecLabel[] }) {
  if (labels.length === 0) return null;

  const show = (label: SpecLabel) => {
    const row = document.getElementById(specId(label));
    row?.scrollIntoView({ block: 'nearest' });
    row?.focus({ preventScroll: true });
  };

  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-4 text-sm text-muted">
      Check it:
      {labels.map((label) => (
        <button key={label} type="button" className={`${TEXT_BUTTON} text-teal`} onClick={() => show(label)}>{label}</button>
      ))}
    </p>
  );
}
