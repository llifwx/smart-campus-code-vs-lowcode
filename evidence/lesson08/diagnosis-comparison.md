# Diagnosis Comparison: Ordinary vs Skill-Instruction

## Setup

The same defective input was diagnosed two ways:

1. **Ordinary diagnosis** — free-form reasoning without the bug-detector skill procedure.
2. **Skill-instruction diagnosis** — following the structured procedure in `bug-detector/SKILL.md`.

Both diagnoses were performed on the same code with the same test suite. The
comparison below is for **BUG-A** (inclusive endpoint overlap) with input
`start=660, end=720, currentTime=540, blocked=false, bookings=[{600,660}]`.

---

## Ordinary Diagnosis (without skill)

**Observation:** The test T01 failed — expected "available" but got "unavailable".

**Reasoning:** The booking 660-720 touches the existing 600-660 booking at
endpoint 660. The function returned unavailable, meaning it thinks they
overlap. Looking at the overlap check, it uses `<=` and `>=` instead of `<`
and `>`. That's the bug — touching endpoints are being treated as overlapping.

**Fix:** Change `<=` back to `<` and `>=` back to `>`.

---

## Skill-Instruction Diagnosis (with bug-detector/SKILL.md)

Following the 6-step procedure:

### Step 1 — Read AC and code

AC4 states: "overlapping bookings rejected, touching endpoints allowed."
Line 73: `const overlaps = start <= b.end && end >= b.start;`
The AC requires strict inequality for touching endpoints to be allowed.

### Step 2 — Deterministic reproduction

Test T01: `checkAvailability(660, 720, 540, false, [{600,660}])` — the
requested interval starts at 660, which equals the existing booking's end
(660). This is a touching endpoint, not an overlap.

Real test output: `expected 'unavailable' to be 'available'`

### Step 3 — Root cause analysis

**Confirmed root cause:** Line 73 uses `<=` and `>=` (non-strict inequality).
For input 660-720 vs booking 600-660:
- `start <= b.end` → `660 <= 660` → `true` (should be `false` with `<`)
- `end >= b.start` → `720 >= 600` → `true`
Both conditions are true, so the function incorrectly reports an overlap.

**Hypotheses ruled out:** No other check fires first (660 > 540, duration
60 ≤ 120, blocked=false, range valid). The overlap check is the sole cause.

### Step 4 — Minimal fix

Change line 73 from `start <= b.end && end >= b.start` to
`start < b.end && end > b.start`. No other lines modified.

### Step 5 — Regression test

T01 and T08 already guard this: they test touching endpoints and would fail
if the mutation were reintroduced. Confirmed by running tests with the bug
active (both failed) and after the fix (both passed).

### Step 6 — Structured output

```
defect:       BUG-A — inclusive endpoint overlap
evidence:     T01 failed (expected 'available', got 'unavailable');
              T08 failed (expected 'available', got 'unavailable')
root cause:   src/lib/availability.ts line 73: `<=` and `>=` treat
              touching endpoints as overlapping, violating AC4
fix:          Restore strict inequalities: `<` and `>`
test:         T01, T08 (touching-endpoint boundary cases)
```

---

## Comparison

| Aspect | Ordinary | Skill-Instruction |
|--------|----------|-------------------|
| Identifies defect | Yes | Yes |
| Cites AC | No | Yes (AC4) |
| Cites exact line | No | Yes (line 73) |
| Distinguishes confirmed vs hypothesis | No | Yes (confirmed root cause, hypotheses ruled out) |
| Deterministic reproduction input | Implicit | Explicit (660,720,540,false,[{600,660}]) |
| Structured output format | No | Yes (defect/evidence/root cause/fix/test) |
| Regression test identified | Implicit | Explicit (T01, T08) |

## Label: Skill Condition

This comparison is a **prompt-only simulation** of the bug-detector skill
condition. The skill instructions were provided as additional context to the
same reasoning process. This is **not** an installation test or a fresh-chat
comparison — both diagnoses were produced in the same session by the same
agent. The comparison shows the structural difference in output quality when
following a defined procedure versus free-form reasoning, but does not control
for session effects, prior context, or model state. A fair comparison would
require independent sessions with and without the skill loaded.
