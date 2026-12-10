# Repo rules

## Commits

- Write every commit as the repository owner (`karume-labs <danielkarume@outlook.com>`), which is the default `git config` in this checkout.
- Never add a co-author line, a "generated with" line, or any tool or assistant name to a commit message. The message is the reason for the change and nothing else.
- Do not push unless the user asks.

## How to work here

- Design system only: no hardcoded colours in `apps/mobile`; use the theme tokens.
- Every change to `apps/mobile`: `bunx tsc --noEmit` and `bunx biome check` before the commit.
- Site copy in `apps/www` must be checkable against what `apps/mobile` really does.
