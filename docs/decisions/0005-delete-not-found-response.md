Status: Accepted

# 0005 Not-found response for deleting a note

Date: 2026-12-06
Spec: docs/specs/0001-simple-notes-app.md (AC-13)

## Context
AC-13 requires a not-found error when deletion is requested for a note id that does not exist. It does not specify the status code. Ids are opaque ObjectId strings (ADR 0004), so a client can send a value that is not a valid ObjectId at all. Without explicit handling, Mongoose raises a cast error and the request fails with `500`. The UI error behavior for this case is deferred by the spec.

## Decision
1. `DELETE /notes/{id}` responds `404` when no note with that id exists.
2. An `id` that is not a valid ObjectId also responds `404`, because no note can have that id. It is checked before querying the database.
3. Order of evaluation follows ADR 0001: try the conditional delete; if nothing was deleted, `409` when the note exists, otherwise `404`.
4. The 404 body is not decided here; it follows whatever the owner decides for the 409 body (see ADR 0001, Questions for the owner), so both error responses stay consistent.

## Alternatives Considered
- **A. `404` for both nonexistent and malformed ids (chosen).**
  Pros: matches "not found" literally; keeps the id opaque; one client-visible case; no `500` from cast errors.
  Cons: a client bug that sends a malformed id is reported as not-found instead of a bad request.
- **B. `404` for nonexistent ids, `400` for malformed ids.**
  Pros: more precise for debugging.
  Cons: exposes the id format in the contract; adds an error case the spec does not ask for.
- **C. Idempotent delete returning `204` for missing notes.**
  Pros: common REST practice for retries.
  Cons: contradicts AC-13, which requires a not-found error. Rejected.

## Consequences
- The contract documents `404` on `DELETE /notes/{id}`.
- Backend tests cover a well-formed but missing id and a malformed id.
- A note deleted concurrently by another client resolves to `404`, which matches the conditional delete flow.

## Recommendation
Adopt alternative A.

## Questions for the owner
None beyond ADR 0001 question 1 (error body), which applies to the 404 body as well.
- Owner answer (Gate 2, 2026-12-06, relayed by ceo): ADR 0001 question 1 answered (a). 404 is documented in the contract with no body schema.
