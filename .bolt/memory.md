# Project memory

## Product intent & audience

- Smart Campus Room Availability Checker: a browser-only app that checks room availability against fictional booking data.
- Audience appears to be students/staff querying room status; no real persistence or user accounts.

## Brand personality & voice

- Review context suggests clean, utility-first UX with a header/footer clarifying data is fictional and not saved.

## Visual design & UX direction

- Current-time controls include a number input (clamped 0–1440) and a range slider (attrs capped 1440 but unclamped in handler) — slight inconsistency noted.
- Stale-result banner keyed off multiple inputs via string concatenation in `src/App.tsx`.
- Icons via lucide-react; styling via Tailwind; path alias `@/` → `src/`.

## Decisions, constraints & rationale

- No backend by design (per AGENTS.md), though a Supabase package is installed and DB provisioned; no Supabase client initialized in `src/`.
- Default bookings are frozen and copied via `copyDefaultBookings` in `src/App.tsx` to prevent mutation.
- Room name canonicalized in `src/lib/defaults.ts`, but a hard-coded "Study Room A101" remains in `src/lib/availability.ts` line ~69 (duplicated).
- `checkAvailability` takes 5 positional params (4 numbers) — fragile to arg-order swaps.
- Baseline/`.bak` copies stored under `src/lib/__baseline__/` inside `src/`; risk of accidental imports or grep noise.
- 42 passing tests exist (including T42 frozen-object test); lesson10 evidence logs referenced in snapshots but directory absent on disk.

## Open questions & assumptions

- Intent of installed Supabase package vs. "no backend" stance in AGENTS.md is unresolved; future agents may misinterpret.
- Stale-result key is a manual string convention; adding a new input requires manual update.
- No tests/typecheck/lint/build were run during review; findings are static-analysis only.