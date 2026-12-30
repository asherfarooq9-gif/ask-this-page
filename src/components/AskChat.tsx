'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent, UIEvent } from 'react';
import type { ConnectionState } from '@tensorpass/aiconnect';
import { useAiConnect } from '@tensorpass/aiconnect-react';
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

  const start = (question: string) => {
    // The visitor's own question is always shown, wherever they were reading.
    followRef.current = true;
    onAsk();
    void send(question);
    // The clicked button is about to disappear, so keep keyboard users in the form.
    inputRef.current?.focus();
  };

  const ask = (question: string) => {
    if (!question.trim() || busy || !answering) return;
    setDraft('');
    start(question.trim());
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    ask(draft);
  };

  const retry = (question: string) => {
    dropFailedTurn();
    start(question);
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
      aria-label="Chat with your AI"
      className="mt-4 flex min-h-0 flex-col wide:flex-1"
    >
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
        className={turns.length > 0 ? 'min-h-0 wide:overflow-y-auto' : ''}
      >
        <ol className={turns.length > 0 ? 'space-y-6 py-3 text-lg' : ''}>
          {turns.map((turn, index) => {
            const last = index === turns.length - 1;
            const finished = !(busy && last);
            return (
              <li key={index}>
                <p className="wrap-anywhere text-xl font-semibold">
                  <span className="sr-only">You asked: </span>
                  {turn.question}
                </p>
                {(turn.answer || !finished) && (
                  <p className="mt-2 whitespace-pre-wrap wrap-anywhere leading-relaxed">{turn.answer || 'Thinking…'}</p>
                )}
                {turn.stopped && <p className="mt-1 text-sm text-muted">Stopped.</p>}
                {finished && <Evidence labels={mentionedSpecs(turn.answer)} />}
              </li>
            );
          })}
        </ol>
      </div>

      {(error || canRetry) && (
        <div className="mb-3 rounded-xl bg-[#fbeceb] px-4 py-2 text-sm text-[#8c1d18]">
          {error && <p role="alert" className="py-1">{error}</p>}
          {canRetry && lastTurn && (
            <button type="button" className={TEXT_BUTTON} onClick={() => retry(lastTurn.question)}>Try again</button>
          )}
        </div>
      )}

      {answering || busy ? (
        <div>
          {turns.length === 0 && (
            <ul className="divide-y divide-line">
              {suggestions.map((question) => (
                <li key={question}>
                  <button
                    type="button"
                    className="min-h-12 w-full text-left font-medium underline-offset-4 hover:underline"
                    onClick={() => ask(question)}
                  >
                    {question}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={submit} className="mt-3 flex rounded-full border border-[#7f8fa0] bg-white p-1 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-navy">
            <input
              ref={inputRef}
              aria-label="Your question"
              placeholder="Ask a question"
              maxLength={MAX_QUESTION}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              // 16px text stops iOS zooming on focus.
              className="h-12 min-w-0 flex-1 rounded-full px-5 text-lg outline-none! placeholder:text-muted"
            />
            {/* Keys keep two separate buttons. Reusing one lets a Stop click submit the draft. */}
            {busy ? (
              <button key="stop" type="button" onClick={stopAnswer} className={`${BUTTON} bg-line`}>Stop</button>
            ) : (
              <button key="ask" type="submit" disabled={!draft.trim()} className={`${BUTTON} bg-ink text-white disabled:bg-line disabled:text-muted`}>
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
      <p className="mt-2 text-sm">AI can make mistakes. Check answers against the specifications.</p>
    </section>
  );
}

const BUTTON = 'h-12 rounded-full px-6 font-medium transition duration-100 active:scale-[0.98]';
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
        <button key={label} type="button" className={`${TEXT_BUTTON} text-navy`} onClick={() => show(label)}>{label}</button>
      ))}
    </p>
  );
}
