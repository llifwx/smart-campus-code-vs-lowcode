# Lesson 08 Practice Report

## Project

Smart Campus Room Availability Checker — a React + TypeScript prototype with
a `checkAvailability` function that validates booking requests against
acceptance criteria (AC1–AC5).

## Baseline

| Item | Value |
|------|-------|
| Test framework | Vitest 2.1.9 |
| Baseline tests | 40 passed, 0 failed |
| Implementation | `src/lib/availability.ts` |
| Test file | `src/lib/availability.test.ts` |
| UI | `src/App.tsx` |
| Baseline saved | `evidence/lesson08/baseline/` |
| Baseline log | `evidence/lesson08/baseline/test-baseline.txt` |

## Controlled Defect Experiments

Two defects were introduced in temporary isolated copies of `availability.ts`,
tested against the unchanged 40-test suite, diagnosed, and restored. At no
point was defective code left in production.

### BUG-A: Inclusive Endpoint Overlap

**Mutation:** Line 73 — changed `start < b.end && end > b.start` to
`start <= b.end && end >= b.start`.

**Effect:** Touching endpoints (where start equals an existing booking's end,
or end equals an existing booking's start) are incorrectly treated as
overlapping, violating AC4.

**Failing tests (real output):**
- T01: 660-720 touching after existing booking → expected "available", got "unavailable"
- T08: 570-600 touching before existing booking → expected "available", got "unavailable"

**Test counts while buggy:** 2 failed, 38 passed (40 total)

**Root cause:** Non-strict inequality operators `<=` and `>=` include
boundary equality as overlap. AC4 requires that intervals sharing only an
endpoint (e.g., 600-660 and 660-720) must be allowed.

**Fix:** Restore strict inequalities `<` and `>`.

**Evidence files:**
- `evidence/lesson08/bug-a/availability.bug-a.ts` — buggy copy
- `evidence/lesson08/bug-a/diff-bug-a.txt` — minimal diff
- `evidence/lesson08/bug-a/test-bug-a.txt` — real failing test output
- `evidence/lesson08/bug-a/test-bug-a-restored.txt` — real post-restore output

### BUG-B: Bookings Array Mutation

**Mutation:** Inserted `bookings.push({ start, end });` before the
`return { status: 'available' };` statement.

**Effect:** Each successful availability check mutates the caller's bookings
array by appending the requested interval, violating AC5.

**Failing test (real output):**
- T15: bookings array and contents remain unchanged → expected length 1, got 2

**Test counts while buggy:** 1 failed, 39 passed (40 total)

**Root cause:** `bookings.push()` mutates the array reference passed by the
caller. AC5 requires that checking availability must not modify booking data.
The test snapshots the array before calling `checkAvailability` three times,
then asserts the length and contents are unchanged. The push increased the
length from 1 to 2.

**Fix:** Remove the `bookings.push({ start, end });` line.

**Evidence files:**
- `evidence/lesson08/bug-b/availability.bug-b.ts` — buggy copy
- `evidence/lesson08/bug-b/diff-bug-b.txt` — minimal diff
- `evidence/lesson08/bug-b/test-bug-b.txt` — real failing test output
- `evidence/lesson08/bug-b/test-bug-b-restored.txt` — real post-restore output

## Bug-Detector Skill

Created `bug-detector/SKILL.md` with valid YAML frontmatter:

```yaml
name: bug-detector
description: >-
  Systematic procedure for detecting, diagnosing, and confirming software defects
  using acceptance criteria, source code inspection, and deterministic test
  reproduction. Produces a structured defect report with root cause, minimal fix,
  and regression test.
```

The skill defines a 6-step procedure:
1. Read AC and code
2. Deterministic reproduction
3. Root cause analysis (confirmed vs hypotheses)
4. Minimal fix without editing tests
5. Regression test
6. Structured output (defect | evidence | root cause | fix | test)

## Agent Configuration

Created `agents/openai.yaml` with provider, model, description, instructions,
and constraints for the bug-detector agent.

## Diagnosis Comparison

A prompt-only simulation compared ordinary free-form diagnosis vs
skill-instruction-guided diagnosis for the same BUG-A input. The comparison
is saved in `evidence/lesson08/diagnosis-comparison.md`.

**Label:** This is a **prompt-only simulation**, not an installation test or
fresh-chat comparison. Both diagnoses were produced in the same session by
the same agent. The skill condition was simulated by providing the skill
instructions as additional reasoning structure. A fair comparison would
require independent sessions with and without the skill loaded.

Key difference: the skill-instructed diagnosis cites the AC, exact line
number, distinguishes confirmed root causes from ruled-out hypotheses,
provides explicit reproduction input, and produces structured output.

## Final Verification

| Check | Result | Evidence file |
|-------|--------|---------------|
| Tests | 40 passed, 0 failed | `evidence/lesson08/final-tests.txt` |
| Typecheck | Passed (exit 0) | `evidence/lesson08/final-typecheck.txt` |
| Build | Succeeded (exit 0) | `evidence/lesson08/final-build.txt` |

## Files Created

| Path | Purpose |
|------|---------|
| `evidence/lesson08/baseline/availability.ts` | Baseline source copy |
| `evidence/lesson08/baseline/availability.test.ts.bak` | Baseline test copy |
| `evidence/lesson08/baseline/App.tsx` | Baseline UI copy |
| `evidence/lesson08/baseline/test-baseline.txt` | Real baseline test log |
| `evidence/lesson08/bug-a/availability.bug-a.ts` | BUG-A buggy copy |
| `evidence/lesson08/bug-a/diff-bug-a.txt` | BUG-A minimal diff |
| `evidence/lesson08/bug-a/test-bug-a.txt` | BUG-A real failing test log |
| `evidence/lesson08/bug-a/test-bug-a-restored.txt` | BUG-A post-restore log |
| `evidence/lesson08/bug-b/availability.bug-b.ts` | BUG-B buggy copy |
| `evidence/lesson08/bug-b/diff-bug-b.txt` | BUG-B minimal diff |
| `evidence/lesson08/bug-b/test-bug-b.txt` | BUG-B real failing test log |
| `evidence/lesson08/bug-b/test-bug-b-restored.txt` | BUG-B post-restore log |
| `evidence/lesson08/defect-log.md` | Structured defect log |
| `evidence/lesson08/diagnosis-comparison.md` | Ordinary vs skill diagnosis |
| `evidence/lesson08/final-tests.txt` | Final test log |
| `evidence/lesson08/final-typecheck.txt` | Final typecheck log |
| `evidence/lesson08/final-build.txt` | Final build log |
| `evidence/lesson08/report.md` | This report |
| `bug-detector/SKILL.md` | Bug-detector skill with YAML frontmatter |
| `agents/openai.yaml` | OpenAI agent configuration |

## Preservation Confirmations

- Result API (`{ status: 'available' } | { status: 'unavailable'; reason: string }`) unchanged.
- All 40 tests preserved — no test expectations modified.
- UI (`src/App.tsx`) not modified during this lesson.
- Booking rules unchanged — overlap logic, duration check, blocked check, and
  current-time check all retain their original semantics.
- No defective code left in production — both mutations were restored and
  verified with full test runs.

## Remaining Limitations

- The diagnosis comparison is a prompt-only simulation within a single
  session, not a controlled experiment across independent sessions.
- No visual/browser testing was performed.
- The ZIP package (if created) contains source evidence only; it does not
  include `node_modules` or build artifacts beyond `dist/`.
