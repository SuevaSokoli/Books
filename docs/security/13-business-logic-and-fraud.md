# 13: Business logic and fraud controls

Lexojmë! has **no money**. The slides' sections on prices, currency, money records and sign-up
are marked N/A. Here, "fraud" means abusing the reading chart's rules: faking progress, or
destroying the class's work. Business rules: SPEC-API §4.

## 1. Prices: N/A

No prices or amounts. The equivalent rule: **the server computes every count and date**
(`readerCount`, `added`, "today" in `Europe/Tirane`); the client sends only ids (rule 9). ✅

## 2. Currency: N/A

## 3. State changes

Loans are the only workflow with states:

```mermaid
stateDiagram-v2
  [*] --> AtHome: POST /api/loans
  AtHome --> Returned: DELETE /api/loans/…?read=false
  AtHome --> ReturnedAndRead: DELETE /api/loans/…?read=true
  Returned --> [*]
  ReturnedAndRead --> [*]: adds a reading record if missing (same transaction)
```

- Lending a book the pupil already has returns the same loan (200), not a second one. ✅
- Returning a loan that doesn't exist → 404; the delete is one statement, so two returns at once can't both succeed. ✅
- Reading records have one state: they exist or not; `(pupil_id, book_id)` is the primary key (rule 10). ✅
- `settings.is_demo` switches only through `POST /api/state/demo`, `PUT /api/state` or `PATCH /api/settings`.

## 4. External commits: N/A

No calls to other systems (doc 05).

## 5. Records (instead of money records)

- One reading record per pupil and book, enforced by the primary key; repeats give `added: 0` (AC9). ✅
- Book titles unique without case, accents or extra spaces (`title_key` unique, AC5). ✅
- Changes across tables run in one transaction (`tx()`): `POST /api/reads` saves nothing if one pupil is unknown (AC10). ✅
- Records are **not** append-only: the teacher may delete a mark (a mistake in class). The audit trail (doc 12 §4) makes deletions visible instead.

## 6. Rollbacks

- **Undo** in the browser sends an earlier snapshot to `PUT /api/state` (SPEC-API §8). It replaces everything in one transaction.
- **Who:** anyone with the session, today. Target: step-up for `PUT`/`DELETE /api/state` and `POST /api/state/demo` (rule 11, Q6).
- **Always audited:** `class.replaced`, `class.wiped`, `class.demo_loaded` (doc 12 §4). ✘ today.
- A daily backup is the way back after a wrong replace (doc 07 §4). ✘ today.

## 7. Sign-up abuse: N/A

No sign-up. Future accounts are created by invitation only (doc 03 §7).

## 8. Abuse cases

| # | Abuse | Control | Status |
|---|---|---|---|
| BL1 | A pupil at the open tablet marks books they didn't read | Login; session ends with the browser, 12 h max; idle timeout and audit trail (target) | ◐ |
| BL2 | Marking the same book many times to climb the chart | Primary key `(pupil_id, book_id)`; `added: 0` | ✅ |
| BL3 | The same book under a near-identical title, to count it twice | Unique `title_key` | ✅ |
| BL4 | Back- or future-dated records through `PUT /api/state` (dates are only checked for format) | Server dates for new marks; refuse future dates in imports (Q13) | ◐ |
| BL5 | Wiping or replacing the whole class | Confirmation, undo in the browser; step-up, audit, backups (target) | ◐ |
| BL6 | A crafted backup that plants a script in a name | Zod lengths and types; `esc()` on output; CSP (target) | ◐ |
| BL7 | Lowering the goal so "goal reached" shows | The goal is the teacher's choice: accepted | — |
| BL8 | Loading the demo over real data by mistake | Confirmation; `isDemo` flag; step-up and backup (target) | ◐ |
| BL9 | Two tablets at once: one undo overwrites the other's marks | Other tabs see changes after a refresh (SPEC-API §6); a state version → 409 on stale snapshots (needs a spec) | ◐ |
| BL10 | Many requests in lesson time to slow the app | Body and array limits; edge rate limits (target) | ◐ |
| BL11 | The projector view exposing one pupil's weak results | Projector shows class totals and books | ✅ |

## 9. Abuse-case checklist (for every new rule)

- [ ] Does a count, date or "already done" come from the client? (It must not.)
- [ ] Sent twice (double tap on the tablet)? Is the result the same?
- [ ] Two tablets at once? Can one silently overwrite the other?
- [ ] Another class's id (once tenants exist)? → 404.
- [ ] A pupil with the open tablet: what is the worst they can do?
- [ ] Can it destroy data? Then: step-up, audit event, way back.
