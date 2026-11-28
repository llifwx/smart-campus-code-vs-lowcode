# Smart Campus Room Availability Checker — code-based vs low-code

Practice work #12 (Lesson 12): the same booking-availability contract built twice and compared.

| | Code-based | Low-code |
|---|---|---|
| Stack | React 18 + TypeScript + Vite (Bolt.new) | Appsmith Cloud |
| Live demo | https://smart-campus-room-av-buln.bolt.host | https://app.appsmith.com/app/my-first-application/page1-6b07fa5a7923b5dd7966d2c6 |
| Source | `src/` (rules: `src/lib/availability.ts`, contract tests: `src/lib/contract.test.ts`) | `lowcode/appsmith-export.json` (import into Appsmith), logic: `lowcode/Rules.js` |
| Shared tests T1–T8 | 8/8 (70/70 total) | 8/8 |

- Report: `report/Practice13-Report.pdf` (HTML source `report/report.html`, screenshots in `report/screenshots/`)
- Evidence logs: `evidence/lesson12/`
- **Assignment #06** (agentic review, security, release decision): `report/assignment06/Assignment06-Report.pdf`, evidence in `evidence/assignment06/` (review log, SAST/SCA output, before/after repro, final test/build logs). Common suite T1–T11: 11/11 for both approaches; 81/81 automated tests.
- All data is fictional (one room, one booking 10:00–11:00). No secrets, logins or personal data.

## Run the code-based version

```bash
npm ci
npm test        # vitest: 70 tests
npm run dev
```
