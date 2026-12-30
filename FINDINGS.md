# AI Connect notes (v0.1.30, commit e87f595, read 2026-12-30)

No plain typos found in pages read. Not an exhaustive review.

## Findings

1. **README overstates leak protection.** It says an answer stops on "a repeat of your instructions". The answer guard checks for envelope tags and the salt. `validateAnswer()` passed a verbatim repeat of an instruction sentence. Deny and withhold patterns are separate, site-configured checks.
2. **Tool rules sent without tools.** A chat with no tools still gets "Call the tools by their names" and tool-result rules.
3. **Style rule added silently.** Every system prompt bans em and en dashes. Not found in the README or guards docs page.
4. **Next.js quickstart paths mix.** `src/app/layout.tsx`, then `app/aiconnect/callback/page.tsx`. With `src/`, the second should be `src/app/...`.
5. **Next.js quickstart prompt names tools** (`list_genres`, `search_books`) that the page never builds. The MCP guide does.

## First pull request ideas

1. **Fix the README sentence** (finding 1). Docs only. Smallest, safest start.
2. **Skip tool rules when no tools exist** (finding 2). Saves tokens each request. It touches guards, so open an issue first. CONTRIBUTING requires a real model leak trace for guard changes, so it may be declined.
3. **Add the sign-in callback route to `examples/nextjs`.** The quickstart recommends one; the example lacks it. Ask maintainers first: they close unrequested example changes.

Findings 4 and 5 are website docs, outside the repo. File an issue instead.

Before any PR: read CONTRIBUTING.md. Outside PRs need two peer reviews and must name the AI models used. Repo work needs Node 26.
