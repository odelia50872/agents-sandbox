Status: Accepted

# 0007 Test strategy for backend persistence and web screens

Date: 2026-12-06
Spec: docs/specs/0001-simple-notes-app.md (all acceptance criteria)

## Context
Each acceptance criterion needs a test. Project Config fixes Vitest as the backend test runner. The web workspace has no test setup yet, and AC-9 (empty state), AC-11 (hidden delete button) and AC-1/AC-2 (health screen states) are web behavior. On the backend, the core rule (ADR 0001) is a MongoDB query condition, so mocking the database would not test it. `npm test` must keep working without manual steps beyond `npm install`.

## Decision
1. **Backend:** integration tests through Fastify `inject` against a real MongoDB provided by `mongodb-memory-server`, started once per test file (or globally), with collections cleared between tests. The MongoDB binary version is pinned to the major version used in `docker-compose.yml` (7). Time-dependent tests use the injectable clock from ADR 0001; health tests use the injectable readiness function from ADR 0003.
2. **Web:** Vitest with the `jsdom` environment and React Testing Library. Tests render screens with an in-memory router and stub the API layer (a single web API module, or `fetch`). No browser end-to-end tool is introduced.
3. The root `npm test` runs both workspaces' tests (the web workspace gains a `test` script).

## Alternatives Considered
- **Backend A. `mongodb-memory-server` (chosen).**
  Pros: self-contained; `npm test` needs no Docker; real MongoDB semantics for the conditional delete and sorting.
  Cons: downloads a MongoDB binary on first run (about 100 MB, cached); may need configuration on unusual platforms.
- **Backend B. The Docker Compose MongoDB with a separate test database.**
  Pros: same server image as development; no extra dependency.
  Cons: tests fail unless Docker and the container are running; shared state with the dev database container.
- **Backend C. Mock the persistence layer.**
  Pros: fastest; no database.
  Cons: does not exercise the query that enforces the 7-day rule (AC-12, AC-14) or the ordering (AC-8).
- **Web A. Vitest + jsdom + React Testing Library (chosen).**
  Pros: same runner as the backend; fast; tests behavior visible to the user.
  Cons: three new dev dependencies.
- **Web B. Browser end-to-end tests (for example Playwright).**
  Pros: highest fidelity, covers persistence after reload (AC-4) across the full stack.
  Cons: heavy setup (browsers, running backend and database) out of proportion for this spec.

## Consequences
- `backend/package.json` gains `mongodb-memory-server` as a dev dependency.
- `web/package.json` gains `jsdom`, `@testing-library/react` (and its peer dependencies) and a `test` script; Vitest is configured for the web workspace.
- AC-4 "persists after reload" is covered by backend tests (create then list from storage) plus a web test that the list shows the created note without reload; there is no full-stack browser test.
- Package versions are verified against the installed versions by the devs before use.

## Recommendation
Adopt backend alternative A and web alternative A.

## Questions for the owner
1. Confirm that no browser end-to-end test is required for this spec (AC-4 "persists after reload" is covered by backend plus web component tests).
   - Owner answer (Gate 2, 2026-12-06, relayed by ceo): confirmed. No browser end-to-end tests for this spec.
