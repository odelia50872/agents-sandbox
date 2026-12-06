Status: Accepted

# 0001 Enforcement of the old-note deletion rule

Date: 2026-12-06
Spec: docs/specs/0001-simple-notes-app.md (AC-7, AC-10, AC-12, AC-14)

## Context
A note may be deleted only when it is "old": its age, measured from `createdAt` using server time, is at least 7 days (a note exactly 7 days old is old). The threshold is fixed and not configurable. The server must enforce the rule regardless of the client and reject a younger note with HTTP 409, leaving it in storage. Notes are never edited, so `createdAt` is immutable once written.

The same rule also drives the UI (the delete button is hidden for notes that are not old, see ADR 0002), so it needs a single definition on the server.

## Decision
1. **Single rule definition.** The backend defines one constant `OLD_NOTE_AGE_MS = 7 * 24 * 60 * 60 * 1000` (not read from environment or config) and one pure function that returns the cutoff instant `cutoff(now) = now - OLD_NOTE_AGE_MS`. A note is old if and only if `createdAt <= cutoff(now)` (inclusive, so exactly 7 days is old). Every place that needs the rule uses this function.
2. **Server clock, injectable.** "Now" comes from a clock function (`() => Date`) passed into `buildApp`, defaulting to the system clock. `createdAt` is assigned by the server from the same clock on insert; any client-supplied `createdAt` is ignored. Tests inject a fixed clock to cover the boundary (7 days minus 1 ms, exactly 7 days, more than 7 days).
3. **Atomic conditional delete.** `DELETE /notes/{id}` runs one conditional delete: delete the document matching both the id and `createdAt <= cutoff(now)`.
   - If one document was deleted: respond `204 No Content`.
   - If nothing was deleted: check whether a note with that id exists. If it exists, respond `409` (note is not old, nothing deleted). If it does not exist, respond with the not-found response defined in ADR 0005.
4. The 409 response carries only the status code as defined by the spec. Its message and body are deferred by the spec and are not decided here (see Questions for the owner).

## Alternatives Considered
- **A. Read, check in application code, then delete (two queries always).**
  Pros: the rule reads as plain application logic; straightforward to follow.
  Cons: two database round trips on every successful delete; the rule lives in code instead of in the delete condition, so a future bug in the check could delete a young note.
- **B. Atomic conditional delete with fallback existence lookup (chosen).**
  Pros: the rule is part of the delete condition, so a young note can never be deleted by this code path; one round trip on success; concurrent deletion by another client naturally resolves to not-found.
  Cons: a second query on the failure path to tell 409 from not-found; slightly less obvious than alternative A.
- **C. Enforce only in the UI.**
  Pros: no server logic.
  Cons: violates AC-14. Rejected.
- **D. Configurable threshold (environment variable).**
  Pros: easier manual testing.
  Cons: the spec fixes the threshold; testability is achieved through the injectable clock instead. Rejected.

## Consequences
- `buildApp` gains an options parameter (at least `clock`); the existing health test continues to work with defaults.
- The cutoff function is shared with the `deletable` computation (ADR 0002), so UI visibility and server enforcement cannot drift apart.
- Boundary tests are deterministic and do not depend on wall-clock time.
- The contract must document `204`, `409` and the not-found response for `DELETE /notes/{id}`.

## Recommendation
Adopt alternative B: one rule constant and cutoff function, injectable server clock, atomic conditional delete with an existence lookup to separate 409 from not-found.

## Questions for the owner
1. The 409 body is deferred by the spec, but the contract must say something about the 409 response. Options: (a) document 409 with no body schema ("body unspecified, clients must rely on the status code only"), or (b) let it carry the framework's default error body as a placeholder without it being part of the contract. Recommendation: (a).
   - Owner answer (Gate 2, 2026-12-06, relayed by ceo): (a). 409 is documented in the contract with no body schema; clients rely on the status code only. Applied in contracts/openapi.yaml.
