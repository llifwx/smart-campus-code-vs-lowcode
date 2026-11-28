# AGENTS.md

## Project

Smart Campus room availability checker. One room (Study Room A101), fictional data only. The app checks whether a requested time slot is valid and free; it does not save or confirm bookings.

## Constraints

- Preserve AC1-AC6 behaviour and the existing test expectations.
- No backend, no login, no booking creation.
- Keep the current UI layout and visual design.
- No database or external services. The browser-only design is intentional. The unused @supabase/supabase-js dependency was removed with human approval (Assignment #06, SCA finding F8). Do not add or remove dependencies without human approval.
- No secrets, API keys or credentials in code, docs or logs. No external deployments, publishing or pushes without explicit human approval.
- AC6 is not defined in this repository. Do not invent it: treat the contract as AC1-AC5 (as labelled in src/lib/availability.test.ts) and ask the human for the AC6 wording.

## Structure

- Booking rules: `src/lib/availability.ts`
- UI: `src/App.tsx`
- Tests: `src/lib/availability.test.ts`

## Engineering rules

- Prefer pure functions and minimal changes.
- Use at most 2 patterns, and only when justified.
- Do not mutate booking fixtures or the bookings array passed to rule functions.
- Keep responsive UI feedback (inline field errors, live preview, stale-result notice).
- Do not weaken existing test assertions. Add tests; do not loosen or delete them.
- Import project modules with the `@/` alias.

## Verification

- Run `npm test` and `npm run build` before reporting a change as complete.
- Add focused regression tests for any rule or validation change.
- Report changed files, the rationale for each change, and the test results.
- Also run `npm run typecheck` and `npm run lint`; both must exit 0.
- Never report a test, build or check as passed unless it was actually executed; list any check that was not run.
- Changes must be delivered as a reviewable diff with test output; a human approves before any merge or publish.
