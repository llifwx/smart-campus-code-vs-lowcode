# Lesson 08 Defect Log

## BUG-A: Inclusive Endpoint Overlap

| Field | Value |
|-------|-------|
| **Defect ID** | BUG-A |
| **Acceptance criterion** | AC4 — overlapping bookings rejected, touching endpoints allowed |
| **File** | `src/lib/availability.ts`, line 73 |
| **Original code** | `const overlaps = start < b.end && end > b.start;` |
| **Mutated code** | `const overlaps = start <= b.end && end >= b.start;` |
| **Failing tests** | T01 (660-720 touching after existing booking), T08 (570-600 touching before existing booking) |
| **Test counts (buggy)** | 2 failed, 38 passed (40 total) |
| **Root cause** | Changing `<` to `<=` and `>` to `>=` makes touching endpoints (where start equals booking.end or end equals booking.start) count as overlapping. AC4 requires touching endpoints to be allowed. |
| **Minimal fix** | Restore strict inequalities: `start < b.end && end > b.start` |
| **Regression tests** | T01, T08 — these test touching-endpoint cases that only pass with strict inequalities |
| **Restoration verified** | 40/40 passed after restore |

### Actual assertion output (BUG-A)

```
FAIL  T01: 660-720 touching after existing booking -> available
AssertionError: expected 'unavailable' to be 'available'
  Expected: "available"
  Received: "unavailable"

FAIL  T08: 570-600 touching before existing booking -> available
AssertionError: expected 'unavailable' to be 'available'
  Expected: "available"
  Received: "unavailable"
```

---

## BUG-B: Bookings Array Mutation

| Field | Value |
|-------|-------|
| **Defect ID** | BUG-B |
| **Acceptance criterion** | AC5 — checking availability does not modify booking data |
| **File** | `src/lib/availability.ts`, line 82 (inserted before return) |
| **Original code** | `return { status: 'available' };` |
| **Mutated code** | `bookings.push({ start, end });` inserted before `return { status: 'available' };` |
| **Failing tests** | T15 (bookings array and contents remain unchanged after checking) |
| **Test counts (buggy)** | 1 failed, 39 passed (40 total) |
| **Root cause** | `bookings.push({ start, end })` mutates the caller's array, adding the requested booking to the existing bookings list. AC5 requires that checking availability must not modify booking data. The test checks `bookings.length` against a snapshot taken before the calls, and the push increases the length from 1 to 2. |
| **Minimal fix** | Remove the `bookings.push({ start, end });` line |
| **Regression test** | T15 — snapshots the bookings array, calls checkAvailability three times, then asserts the array is unchanged |
| **Restoration verified** | 40/40 passed after restore |

### Actual assertion output (BUG-B)

```
FAIL  T15: bookings array and contents remain unchanged after checking
AssertionError: expected 2 to be 1
  Expected: 1
  Received: 2
```
