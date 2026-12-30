# Plan: Ask about this page

## Choice
- [x] `@tensorpass/aiconnect` + `@tensorpass/aiconnect-react`
- [x] `useAiChat` hook, own Tailwind UI
- [x] No MCP: product facts fit prompt

## Steps
- [x] Product page
- [x] Chat widget
- [x] No-wallet message
- [x] Sign-in callback route
- [x] README, findings, interview notes
- [x] Lint, typecheck, build
- [x] Browser test (stub wallet)
- [x] Push to GitHub

## Review
- Build, lint, types pass
- Fake wallet: connect, answer, error, retry
- Real extension: untested

## Tests and CI
- 30 browser tests, fake wallet, two sizes
- GitHub workflow: lint, types, build, tests
- Open: Disconnect leaves answers on screen
- Real extension: still untested
