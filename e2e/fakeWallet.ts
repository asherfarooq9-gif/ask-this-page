// Stands in for the AI Wallet extension, which cannot run here.
// Follows the SDK's contract: @tensorpass/aiconnect/dist/walletProvider.d.ts.
import type { Locator, Page } from '@playwright/test';

export interface WalletError {
  status: number;
  reason?: 'declined' | 'closed';
  code?: string;
}

export interface FakeWalletOptions {
  /** Connected on load. Default true. */
  approved?: boolean;
  /** connect() rejects with this. */
  connectError?: WalletError;
  /** The first chat rejects with this. Later chats answer. */
  firstChatError?: WalletError;
  /** Stream a first piece, then wait for releaseAnswer() or Stop. */
  holdAnswer?: boolean;
  /** No wallet on the page until announceWallet(). */
  announceLate?: boolean;
}

interface ChatParams {
  messages: { role: string; content: string }[];
}

interface WalletLink {
  connected: boolean;
  providerName?: string;
  model?: string;
}

type ChatEvent =
  | { kind: 'start'; providerName: string; model: string }
  | { kind: 'text'; delta: string };

interface FakeWalletControls {
  chats: ChatParams[];
  release: () => void;
  /** The next chat rejects with this, once. */
  failNext?: WalletError;
  /** Streams one more piece into the held answer. */
  stream: (delta: string) => void;
  /** Tells the page about a change made inside the wallet. */
  changeLink: (link: WalletLink) => void;
  wallet: unknown;
}

declare global {
  interface Window {
    fakeWallet: FakeWalletControls;
    aiwallet?: unknown;
  }
}

export const ANSWER = 'Cold drinks stay cold for 24 hours.';

export async function installFakeWallet(page: Page, options: FakeWalletOptions = {}): Promise<void> {
  // This function runs inside the page, so it can use only its argument.
  await page.addInitScript(({ options, answer }) => {
    const link = { connected: true, providerName: 'Fake AI', model: 'fake' };
    let approved = options.approved ?? true;
    const fail = (error: WalletError) => Object.assign(new Error('Fake wallet refusal'), error);
    const listeners = new Set<(link: WalletLink) => void>();
    const controls: FakeWalletControls = {
      chats: [],
      release: () => {},
      failNext: options.firstChatError,
      stream: () => {},
      changeLink: (changed) => listeners.forEach((listener) => listener(changed)),
      wallet: null,
    };

    const chat = async (params: ChatParams, onEvent: (event: ChatEvent) => void, signal?: AbortSignal) => {
      controls.chats.push(params);
      if (controls.failNext) {
        const error = fail(controls.failNext);
        controls.failNext = undefined;
        throw error;
      }
      onEvent({ kind: 'start', providerName: 'Fake AI', model: 'fake' });
      let content = answer;
      if (options.holdAnswer) {
        onEvent({ kind: 'text', delta: 'Partial ' });
        controls.stream = (delta) => onEvent({ kind: 'text', delta });
        await new Promise<void>((resolve, reject) => {
          controls.release = resolve;
          signal?.addEventListener('abort', () => reject(signal.reason));
        });
        content = `Partial ${answer}`;
      }
      onEvent({ kind: 'text', delta: answer });
      return { message: { role: 'assistant', content }, finishReason: 'stop', model: 'fake' };
    };

    controls.wallet = {
      isAIWallet: true,
      onLink: (listener: (link: WalletLink) => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      request: async (
        method: string, params: ChatParams, onEvent: (event: ChatEvent) => void, signal?: AbortSignal,
      ) => {
        switch (method) {
          case 'status':
            return approved ? link : { connected: false };
          case 'connect':
            if (options.connectError) throw fail(options.connectError);
            approved = true;
            return link;
          case 'disconnect':
            approved = false;
            return undefined;
          case 'chat':
            return chat(params, onEvent, signal);
          default:
            throw new Error(`Fake wallet does not know ${method}`);
        }
      },
    };

    window.fakeWallet = controls;
    if (!options.announceLate) window.aiwallet = controls.wallet;
  }, { options, answer: ANSWER });
}

/** Chats sent since the page loaded. */
export function chatCount(page: Page): Promise<number> {
  return page.evaluate(() => window.fakeWallet.chats.length);
}

export function sentSystemPrompt(page: Page): Promise<string> {
  return page.evaluate(
    () => window.fakeWallet.chats.at(-1)?.messages.find(({ role }) => role === 'system')?.content ?? '',
  );
}

export function releaseAnswer(page: Page): Promise<void> {
  return page.evaluate(() => window.fakeWallet.release());
}

export function streamPiece(page: Page, delta: string): Promise<void> {
  return page.evaluate((text) => window.fakeWallet.stream(text), delta);
}

export function failNextChat(page: Page, error: WalletError): Promise<void> {
  return page.evaluate((next) => { window.fakeWallet.failNext = next; }, error);
}

export function changeLink(page: Page, link: WalletLink): Promise<void> {
  return page.evaluate((changed) => window.fakeWallet.changeLink(changed), link);
}

export function announceWallet(page: Page): Promise<void> {
  return page.evaluate(() => {
    window.dispatchEvent(new CustomEvent('aiwallet:announce', { detail: window.fakeWallet.wallet }));
  });
}

export function chatSection(page: Page): Locator {
  return page.getByRole('region', { name: 'Chat with your AI' });
}
