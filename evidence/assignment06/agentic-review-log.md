# Assignment #06 — Agentic code review log

- Reviewer: Claude Code read-only "Explore" sub-agent (Claude Opus 5.5), 2026-11-28. No edit tools: it could not change files.
- Prompt summary: review `src/App.tsx`, `src/lib/*.ts`, tests, `package.json`, `index.html` against the feature contract for correctness, security, maintainability, testing and failure handling; give file:line, reproduction, fix and confidence for each of at least 6 findings.
- The reviewer returned 10 candidate findings. Each one was then checked by a human-directed step (reading the code, a reproduction script, or tests).

| ID | Category | Location | Finding | Verification | Status | Action |
|---|---|---|---|---|---|---|
| F1 | Correctness | `App.tsx:30-31, 56` | An empty field becomes 0 through `Number('')`. Empty start + 60 gives "PAST_TIME"; 700 + empty duration gives "greater than 0" instead of "required". | `before-fix-repro.txt` shows the old output. | **Confirmed** | **Fixed**: `checkRequest()` in `availability.ts`, 4 regression tests |
| F2 | Feedback | `App.tsx:30-34` | Browser-specific: unparsable text in `type=number` reports `value === ''`, so no inline error appears. | Chromium blocks letters in number fields. Not reproduced in the browsers available. | Plausible / unverified | With F1 fixed, these cases now show "required" instead of a wrong decision |
| F3 | Correctness | `App.tsx:148-151` | The test "current time" field silently becomes 0 on a fractional or empty value. The engine's INVALID_CURRENT_TIME path (test T45) is unreachable from the UI. | Code read: `parseStrictInteger('540.5') === null` → `0`. T45 exists. | **Confirmed** | Not fixed. It only affects a testing-only control. Listed as a limitation |
| F4 | UI vs engine | `App.tsx:213-216` | 1440 + 30 shows "Requested slot: 24:00–24:30" with no error, then the engine says OUT_OF_RANGE. | `before-fix-repro.txt`. | **Confirmed** | **Fixed**: `getDurationFieldError()` adds the end-of-day check, with tests |
| F5 | Maintainability | `App.tsx:36-42` vs `availability.ts` | Duration validation was duplicated with different wording. `getEndFieldError` is now dead code. | Code read; grep shows `getEndFieldError` is used only in tests. | **Confirmed** | **Fixed** (duplication moved into the engine). The dead helper is kept because AGENTS.md forbids deleting tests |
| F6 | Failure handling | `App.tsx:65`, `explain.ts:70,141` | For results caused by invalid input, the explainer shows generic text instead of the reason-specific fallback. | Code read: start == end fails `validateExplainInput`. | Confirmed (low) | Not fixed. The output is safe, just less helpful |
| F7 | Security / privacy | `index.html:8-10` | Template og/twitter image tags load `https://bolt.new/static/og_default.png`, a third-party request. | grep. | **Confirmed** | **Fixed**: tags removed |
| F8 | SCA | `package.json:15` | `@supabase/supabase-js` is unused, and through `realtime-js` it pulls in `ws@8.18.3` (high: GHSA-58qx-3vcg-4xpx, GHSA-96hv-2xvq-fx4p). | `grep` finds no import; `npm audit`; `npm ls ws`. | **Confirmed** | **Fixed** with human approval: `npm uninstall @supabase/supabase-js` → production `npm audit`: 0 vulnerabilities (`npm-audit-prod-after.txt`) |
| F9 | Testing | — | No UI tests. Engine gaps: crossing 1440, repeated operations, boundaries. | Test list reviewed. | **Confirmed** (partly) | T9–T11 and the F1/F4 tests added (81 tests). UI tests not added because they need a new dependency |
| F10 | Robustness | `explain.ts:84-98` | The keyword-based contradiction guard can miss paraphrases from a real LLM. | The mock adapter cannot trigger it, and no real model is connected. | **Unsupported** for the current build (speculative) | None. Revisit before connecting a real model |

Result: 8 confirmed, 1 plausible/unverified, 1 unsupported. Four issues fixed (F1, F4/F5, F7, F8). After the fixes: 81/81 tests pass, typecheck and lint exit 0, and the build succeeds (`final-*.txt`).
