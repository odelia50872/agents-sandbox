Status: Accepted

# 0004 Note identifier format and API representation

Date: 2026-12-06
Spec: docs/specs/0001-simple-notes-app.md (AC-4, AC-7, AC-8, AC-13)

## Context
A note has a server-generated `id`, a `text` string and a server-generated `createdAt` (spec assumptions). The client needs the id to delete a note, and the note must appear in the list after creation without a page reload (AC-4). Storage is MongoDB through Mongoose, whose documents have `_id` (ObjectId) and `__v` by default.

## Decision
1. **Identifier:** the MongoDB `ObjectId` generated on insert, exposed as a 24-character lowercase hexadecimal string in a field named `id`. Clients treat it as opaque and must not parse it.
2. **Representation:** the API returns notes as `{ "id": string, "text": string, "createdAt": string, "deletable": boolean }` (`deletable` from ADR 0002). `createdAt` is an ISO 8601 UTC timestamp with milliseconds (for example `2026-12-06T10:15:30.123Z`). `_id` and `__v` are never exposed. Mapping from the Mongoose document to this shape happens in one place in the backend.
3. **List:** `GET /notes` returns a JSON array of notes ordered by `createdAt` descending, with `id` descending as a tiebreaker for identical timestamps.
4. **Create:** `POST /notes` returns `201` with the created note in the same representation, so the client can add it to the list without refetching.

## Alternatives Considered
- **A. ObjectId hex string as `id` (chosen).**
  Pros: native to MongoDB, no extra generation code or index; unique without coordination; uses the stack already fixed in Project Config.
  Cons: exposes a storage-shaped format (mitigated by declaring it opaque); ids are roughly time-ordered and therefore guessable, which does not matter without authentication.
- **B. UUID v4 stored as the `_id` string.**
  Pros: storage-agnostic format.
  Cons: extra generation code and larger index for no requirement in this spec.
- **C. Sequential integer ids.**
  Pros: short, human-readable.
  Cons: needs a counter collection and atomic increment in MongoDB; adds complexity for no benefit.
- **D. Expose raw `_id` (and `__v`) as stored.**
  Pros: no mapping code.
  Cons: leaks storage details into the contract; ties the client to Mongoose conventions.

## Consequences
- The contract defines a `Note` schema with `id` described as an opaque string (a 24-hex pattern may be documented for reference).
- Path parameters that are not valid ObjectIds must be handled explicitly so they do not surface as `500` errors (see ADR 0005).
- The request body for `POST /notes` is `{ "text": string }`. Text validation limits are deferred by the spec and are not decided here (see Questions for the owner).

## Recommendation
Adopt alternative A.

## Questions for the owner
1. Text validation is deferred, but the server must still decide what to do when `text` is missing or is not a string. Options: (a) reject with `400` using the framework's schema validation (type check only: `text` required and of type string, with no length, trimming or emptiness rules), or (b) accept anything and store it as sent. Recommendation: (a), because it is a type check and not a text validation limit. Please confirm this does not overstep the deferral.
   - Owner answer (Gate 2, 2026-12-06, relayed by ceo): (a). Type-only validation: `text` is required and must be a string, otherwise `400`. No length, trimming or emptiness rules. The 400 response has no body schema (status only), consistent with 409 and 404.
