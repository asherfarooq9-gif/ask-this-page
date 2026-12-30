# Tests and CI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Commit browser tests for the chat, and run them on GitHub for every push.

**Architecture:** Playwright drives the built site. A fake `window.aiwallet`, injected before page load, stands in for the extension. GitHub Actions runs lint, types, build and tests.

**Tech Stack:** Next.js 16.5.3, `@playwright/test` 1.63.0, `@axe-core/playwright` 4.14.1, GitHub Actions.

**Spec:** No separate spec. Source: the user's choice "Tests and CI in repo", plus current behaviour of `src/components/AskChat.tsx` and `src/components/ConnectCard.tsx`.

## Global Constraints

- Pin `@playwright/test` to exactly `1.63.0`. It matches the browser preinstalled in the cloud session.
- Pin `playwright-core` to `1.63.0` too, or axe installs a second, clashing copy.
- These packages are dev dependencies. Visitors download nothing new.
- No secrets, no site key, no real AI account in tests or CI.
- Tests wait on conditions, never fixed sleeps.
- Never reuse a running server. A stale one hid old code once already.
- Do not change `src/`. If a test finds a bug, stop and report it.
- Commits: author Muhammad Asher Farooq (local git config is set), small, one subject.
- Say "fake wallet" in docs. These tests do not prove the real extension works.

## Review Focus

1. Enter pressed while an answer streams: nothing sent, draft kept. (Task 2)
2. Page reloaded after an answer: conversation returns. (Task 2)
3. Question of only spaces: Ask stays disabled, nothing sent. (Task 2)
4. Wallet announces itself after page load: chat connects without reload. (Task 1)
5. Visitor disconnects mid-visit: connect card returns, saved chat is forgotten. (Task 1)

## File Structure

| File | Responsibility |
|---|---|
| `playwright.config.ts` | Server, two screen sizes |
| `e2e/fakeWallet.ts` | Fake wallet and its controls |
| `e2e/connect.spec.ts` | Every connection state |
| `e2e/chat.spec.ts` | Asking, stopping, failing, accessibility |
| `.github/workflows/ci.yml` | Checks on GitHub |

---

### Task 1: Fake wallet and connection tests

**Files:**
- Create: `playwright.config.ts`, `e2e/fakeWallet.ts`, `e2e/connect.spec.ts`
- Modify: `package.json`, `package-lock.json`, `.gitignore`

**Interfaces:**
- Consumes: SDK contract in `node_modules/@tensorpass/aiconnect/dist/walletProvider.d.ts`.
- Produces, from `e2e/fakeWallet.ts`:

```ts
export interface WalletError { status: number; reason?: 'declined' | 'closed'; code?: string }
export interface FakeWalletOptions {
  approved?: boolean;          // default true: connected on load
  connectError?: WalletError;  // connect() rejects with this
  firstChatError?: WalletError; // first chat rejects, later ones answer
  holdAnswer?: boolean;        // stream 'Partial ' then wait for releaseAnswer or abort
  announceLate?: boolean;      // no window.aiwallet until announceWallet()
}
export const ANSWER = 'Cold drinks stay cold for 24 hours.';
export function installFakeWallet(page: Page, options?: FakeWalletOptions): Promise<void>;
export function chatCount(page: Page): Promise<number>;
export function sentSystemPrompt(page: Page): Promise<string>; // system message of last chat
export function releaseAnswer(page: Page): Promise<void>;
export function announceWallet(page: Page): Promise<void>; // dispatches 'aiwallet:announce', detail = wallet
export function chatSection(page: Page): Locator; // section 'Ask about this page'
```

- [x] **Step 1: Install and add scripts**

```bash
npm install -D -E @playwright/test@1.63.0 @axe-core/playwright@4.14.1
npm pkg set scripts.typecheck="next typegen && tsc --noEmit" scripts.test:e2e="playwright test"
```

`next typegen` matters: `next-env.d.ts` is gitignored, so clean checkouts lack it. Add `/test-results` and `/playwright-report` to `.gitignore`.

- [x] **Step 2: Write `playwright.config.ts`**

`testDir: './e2e'`, `baseURL: 'http://localhost:3123'`, `trace: 'off'`, `forbidOnly: !!process.env.CI`, `retries: 0`. Two Chromium projects: `desktop` 1200x900, `mobile` 375x800. `webServer`: command `npm start -- -p 3123`, url the base URL, `reuseExistingServer: false`. Tests need `npm run build` first.

- [x] **Step 3: Write `e2e/connect.spec.ts`**

| Test name | Asserts inside `chatSection` |
|---|---|
| `no wallet: explains how to connect` | 'Connect your own AI to start' visible; link 'Install AI Wallet (opens a new tab)' has `target="_blank"`; question box count 0 |
| `not approved: connects from the SDK window` | `approved: false`; 'AI Wallet found' visible; click 'Connect your AI', then in dialog 'Continue with AI Wallet'; 'Answered by your Fake AI.' visible |
| `declined: says it was not approved` | `reason: 'declined'`; alert is 'The request was not approved. Connect again when you are ready.' |
| `locked: says to unlock` | `code: 'wallet_locked'`; alert is 'AI Wallet is locked. Unlock it, then connect again.' |
| `wallet arriving late connects without reload` | `announceLate`; install steps visible; after `announceWallet`, 'Answered by your Fake AI.' visible |
| `disconnect brings the connect card back and forgets the saved chat` | ask, see `ANSWER`, click Disconnect; 'AI Wallet found' visible; after a reload, `ol` holds no `ANSWER` |
| `page does not scroll sideways` | `scrollWidth <= innerWidth` |

- [x] **Step 4: Run, expect failure**

Run: `npm run build && npm run test:e2e -- connect`
Expected: FAIL, cannot find module `./fakeWallet`.

- [x] **Step 5: Implement `e2e/fakeWallet.ts`** with the interface above

Use `page.addInitScript(fn, options)`. `request` handles `status`, `connect`, `disconnect`, `chat`. Chat calls `onEvent({ kind: 'start', providerName: 'Fake AI', model: 'fake' })`, then text events, and resolves `{ message: { role: 'assistant', content }, finishReason: 'stop', model: 'fake' }`. A held chat rejects with `signal.reason` on abort.

- [x] **Step 6: Run, expect pass**

Run: `npm run test:e2e -- connect`
Expected: 14 passed (7 tests, 2 sizes).

- [x] **Step 7: Commit**

```bash
git add package.json package-lock.json .gitignore playwright.config.ts e2e
git commit -m "Test connection states with a fake wallet"
```

---

### Task 2: Chat behaviour tests

**Files:**
- Create: `e2e/chat.spec.ts`

**Interfaces:**
- Consumes: everything `e2e/fakeWallet.ts` produces in Task 1.
- Produces: nothing later tasks import.

Find answers with `chatSection(page).locator('ol')`. The hidden status line repeats them.

- [x] **Step 1: Write the tests**

| Test name | Asserts |
|---|---|
| `answers a suggested question from page facts` | click 'Will ice last all day?'; `ANSWER` visible; `sentSystemPrompt` contains '750 ml (25 oz)'; focus on question box |
| `Stop keeps the next draft unsent` | `holdAnswer`; ask; fill 'my next draft'; click Stop; 'Stopped.' visible; box value 'my next draft'; `chatCount` is 1; focus on box |
| `Enter during an answer sends nothing` | `holdAnswer`; ask; fill 'too early'; press Enter; `chatCount` is 1; value 'too early' |
| `spaces alone cannot be sent` | fill '   '; Ask disabled; press Enter; `chatCount` is 0 |
| `usage limit shows an error, then retry works` | `firstChatError: { status: 429, code: 'account_limit' }`; alert contains 'usage limit'; click 'Try again'; `ANSWER` visible |
| `conversation survives a reload` | ask; reload; `ANSWER` visible |
| `New chat clears the conversation` | ask; click 'New chat'; `ANSWER` gone; suggestions visible |
| `no accessibility violations` | axe tags `wcag2a, wcag2aa, wcag21aa, wcag22aa`: `[]` before connecting, and after an answer |

- [x] **Step 2: Run, expect pass**

Run: `npm run test:e2e`
Expected: 30 passed.

- [x] **Step 3: Prove the Stop test catches the old bug**

In `AskChat.tsx`, temporarily delete `key="stop"` and `key="ask"`. Run `npm run build && npm run test:e2e -- chat -g "Stop keeps"`.
Expected: FAIL, 2 chats instead of 1. Then `git checkout src/components/AskChat.tsx`, rebuild, rerun: PASS.

- [x] **Step 4: Commit**

```bash
git add e2e/chat.spec.ts
git commit -m "Test asking, stopping, retrying and accessibility"
```

---

### Task 3: GitHub checks and README

**Files:**
- Create: `.github/workflows/ci.yml`
- Modify: `README.md` (sections 'Run it', 'Testing status')

**Interfaces:**
- Consumes: scripts `lint`, `typecheck`, `build`, `test:e2e`.
- Produces: check named `CI / checks`.

- [x] **Step 1: Write the workflow**

```yaml
name: CI
on:
  push:
    branches: [main]
  pull_request:
permissions:
  contents: read
jobs:
  checks:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm run build
      - run: npx playwright install --with-deps chromium
      - run: npm run test:e2e
```

- [x] **Step 2: Rehearse on a clean clone**

Clone the local repo into a new scratch folder. There, run `npm ci`, `lint`, `typecheck`, `build`, `test:e2e`.
Expected: every command exits 0; 30 passed. This catches files that exist only in the working folder.

- [x] **Step 3: Update `README.md`**

Add the CI badge under the title. Under 'Run it', add `npm run build && npm run test:e2e`, and `npx playwright install chromium` for first use. In 'Testing status', keep the line saying the real extension is untested, until the user confirms it.

- [x] **Step 4: Commit and push**

```bash
git add .github README.md
git commit -m "Run checks on every push"
git push origin main
```

If GitHub refuses the workflow file for lack of permission, push Tasks 1 and 2 and tell the user. Do not work around it.

- [ ] **Step 5: Confirm on GitHub**

Run: `gh api repos/asherfarooq9-gif/ask-this-page/commits/main/check-runs --jq '.check_runs[]|"\(.name) \(.conclusion)"'`
Expected: `checks success`. If this session cannot read it, ask the user to open the Actions tab. Report CI as unverified until then.
