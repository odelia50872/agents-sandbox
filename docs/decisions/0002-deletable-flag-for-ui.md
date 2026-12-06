Status: Accepted

# 0002 How the client knows whether a note is deletable

Date: 2026-12-06
Spec: docs/specs/0001-simple-notes-app.md (AC-10, AC-11, AC-14)

## Context
The web client must hide the delete button for notes that are not old (AC-11). Age is measured with server time, and the server is the authority on the rule (ADR 0001). The client therefore needs to know, per note, whether deletion is currently allowed. Showing the user how long until a note becomes deletable is deferred by the spec.

## Decision
Every note returned by the API includes a server-computed boolean `deletable`, calculated at response time as `createdAt <= cutoff(now)` using the shared cutoff function and clock from ADR 0001. The field is not stored in MongoDB. The web client shows the delete button if and only if `deletable` is `true`; it performs no date arithmetic of its own.

A newly created note is returned with `deletable: false`.

## Alternatives Considered
- **A. Server-computed `deletable` boolean (chosen).**
  Pros: uses server time as the spec requires; one rule definition on the server; trivial client logic; easy to test on both sides.
  Cons: the value is a snapshot taken when the list was fetched, so a note that becomes old while the page stays open shows its button only after the next fetch.
- **B. Client computes from `createdAt` using its own clock.**
  Pros: no extra field; visibility updates over time without refetching.
  Cons: client clock skew contradicts "server time"; the 7-day rule is duplicated in the web code and can drift from the server.
- **C. Server returns `serverTime` (or a `deletableAt` timestamp) and the client computes.**
  Pros: corrects clock skew; can update over time without refetching.
  Cons: more moving parts for no required behavior; `deletableAt` is close to the deferred "time until deletable" feature and would pre-empt that decision.

## Consequences
- The `Note` schema in the contract includes `deletable: boolean` (read-only, response only).
- Stale snapshots fail safe: a note can only move from not-old to old, so a stale `false` only hides a button that could have been shown; the server still enforces the rule with 409 for any request.
- If the deferred "time until deletable" feature is specified later, it can add a separate field without changing `deletable`.

## Recommendation
Adopt alternative A.

## Questions for the owner
None.
