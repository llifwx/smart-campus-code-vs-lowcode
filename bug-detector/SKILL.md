---
name: bug-detector
description: >-
  Systematic procedure for detecting, diagnosing, and confirming software defects
  using acceptance criteria, source code inspection, and deterministic test
  reproduction. Produces a structured defect report with root cause, minimal fix,
  and regression test.
---

# Bug Detector Skill

## Purpose

Provide a repeatable, evidence-based procedure for finding and confirming bugs
in code that has acceptance criteria and an automated test suite.

## Procedure

### 1. Read acceptance criteria and code

- Read the acceptance criteria (AC) for the feature under test.
- Read the implementation source code line by line.
- Read the existing test suite to understand what is already covered.
- Note any gap between what the AC requires and what the code or tests enforce.

### 2. Deterministic reproduction

- Construct the minimal input that triggers the suspected defect.
- Run the existing test suite (or a targeted test) to produce a real failure.
- Save the actual terminal output as evidence — never fabricate results.
- If no existing test covers the case, write a minimal regression test that
  reproduces the failure deterministically.

### 3. Root cause analysis

- Identify the exact source line(s) responsible for the failure.
- Distinguish **confirmed root causes** (proven by the failing test and code
  inspection) from **hypotheses** (plausible but not yet verified).
- State the mechanism: why does the defect produce the observed failure?

### 4. Minimal fix

- Apply the smallest possible change that corrects the defect.
- Do not refactor surrounding code, rename variables, or "improve" anything
  beyond the fix.
- The fix must not weaken or skip any existing test assertion.

### 5. Regression test

- Ensure a test exists that would fail if the defect were reintroduced.
- If the existing suite already catches it (as in mutation testing), confirm
  which test IDs fail and document them.
- Run the full suite after the fix to confirm no regressions.

### 6. Structured output

Produce a report with these fields for each defect:

```
defect:       <short name>
evidence:     <test IDs that failed, actual assertion messages>
root cause:   <file, line number, explanation>
fix:          <minimal diff description>
test:         <test ID(s) that guard against reintroduction>
```

## Constraints

- Never leave defective code in production. Always restore the correct
  implementation after diagnosis.
- Never fabricate test output. All evidence must come from real execution.
- Never edit tests to make a defect pass. Tests are the oracle, not the target.
- Save buggy copies and terminal logs as evidence before restoring.
