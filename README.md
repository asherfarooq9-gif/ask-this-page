# Ask about this page

[![CI](https://github.com/asherfarooq9-gif/ask-this-page/actions/workflows/ci.yml/badge.svg)](https://github.com/asherfarooq9-gif/ask-this-page/actions/workflows/ci.yml)

A water bottle product page with an AI chat. Answers run on **the visitor's own AI account** through [AI Connect](https://github.com/tensorpass/aiconnect). The site holds no AI key and pays for no answer.

## What it does

- Shows a demo product, the Ripple 750.
- Answers questions from the page's facts.
- Marks the specs each answer mentions, so visitors can check it.
- Shows a 3D bottle you turn with a finger, mouse or arrow keys.
- Opens the bottle when an answer is about insulation.
- Streams answers, with Stop, retry and New chat.
- Clears the chat on Disconnect.
- Explains how to connect, if nothing is connected.
- Works on phone and desktop.

## Screenshots

![Chat before any wallet is connected](docs/no-wallet.png)

_Placeholder: a connected chat in Chrome with AI Wallet (`docs/connected.png`)._

## How it uses AI Connect

Packages: `@tensorpass/aiconnect` and `@tensorpass/aiconnect-react`, version 0.1.30.

| Piece | Job |
| --- | --- |
| `new AiConnect()` | Finds the wallet, holds connection state |
| `AiConnectProvider` | Shares that state with React |
| `useAiChat` | Conversation, streaming, guards |
| `useAiConnect` | Reads state: none, approval needed, connected |
| `ConnectButton` | Opens the SDK's connect window |
| `finishSignIn` | Closes the sign-in popup |

**Why `useAiChat`, not a ready-made module:** `AiChatInline` or `AiChatPopup` need less code. The hook lets me design the Tailwind UI and the no-wallet message myself.

**Why no `AiConnect.fetch`:** it suits apps already using an AI SDK. This app had none.

**Why no MCP server:** nine facts fit in the system prompt. A large catalog would need MCP tools.

**Why three.js:** a bottle that turns needs real 3D. It loads after the page and draws only while moving. A still picture stands in until then, or without WebGL.

The prompt is sent from the browser, so it holds public facts only.

## Run it

Needs Node.js 20.9 or later. Lint and tests need 22.13 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. To answer, use [AI Wallet](https://chromewebstore.google.com/detail/ai-wallet/gkmgamdkmlidbjfmheeghkcjdofdafge) or sign in with OpenRouter.

Optional site key (free answers, TensorPass sign-in):

```bash
npx @tensorpass/aiconnect site-key your-domain.example
cp .env.example .env.local   # then paste the key
```

Run the browser tests:

```bash
npx playwright install chromium   # first time only
# The empty key keeps a key in .env.local out of the test build.
NEXT_PUBLIC_TENSORPASS_SITE_KEY= npm run build && npm run test:e2e
```

## Testing status

- GitHub runs lint, types, build and browser tests on every push to `main` and every pull request.
- Browser tests use a **fake** `window.aiwallet`, on desktop and phone sizes.
- The same tests run in WebKit, Safari's engine. Real Safari and finger swipes there need a hand check.
- Not yet tested with the real extension.

## What I learned

- Visitor-paid AI needs no server route.
- The wallet exists only in the browser.
- "No wallet" and "not approved" differ.
- Anything in a browser prompt is public.
- The SDK adds its own rules to prompts.

Built with help from Claude. SDK notes: [FINDINGS.md](FINDINGS.md).
