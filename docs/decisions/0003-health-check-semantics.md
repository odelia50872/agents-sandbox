Status: Accepted

# 0003 What the health endpoint checks and returns

Date: 2026-12-06
Spec: docs/specs/0001-simple-notes-app.md (AC-1, AC-2, AC-3)

## Context
AC-1 says the health screen shows OK when the server is running and MongoDB is reachable. AC-2 says the screen shows a non-OK status when the server is unreachable or returns an error. AC-3 fixes the healthy response: HTTP 200 with a JSON `status` field. The current contract and implementation return `200 {"status":"ok"}` unconditionally (process liveness only). Extra health information (database status, version, uptime, server time) is deferred by the spec.

The server connects to MongoDB before it starts listening, but Mongoose can lose the connection later while the process keeps running. In that state, a process-only check would report OK while every notes request fails.

## Decision
1. `GET /api/v1/health` reports healthy only when the process is up **and** the Mongoose connection is in the connected state (`readyState === 1`). No database round trip is made.
2. Healthy: `200` with `{"status":"ok"}` (unchanged).
3. Unhealthy (database not connected): `503` with `{"status":"error"}`. No other fields are added.
4. The web health screen shows OK only for a `200` response whose `status` is `"ok"`. Any other outcome (non-200 status, network failure, unexpected body) is shown as non-OK.
5. The database readiness check is passed into `buildApp` as an injectable function so tests can simulate both states without a live database.

## Alternatives Considered
- **A. Process liveness only (current).**
  Pros: simplest; no dependency on the database.
  Cons: reports OK while MongoDB is unreachable, which contradicts the premise of AC-1.
- **B. Check the Mongoose connection state (chosen).**
  Pros: reflects database reachability as seen by the driver; no extra query or latency; cannot hang.
  Cons: the driver may take a short time to notice a lost connection, so the check can briefly report OK.
- **C. Active ping (`db.admin().ping()`) with a timeout on each request.**
  Pros: most accurate.
  Cons: adds a database round trip and a timeout policy to every health call; a slow database makes the health endpoint slow.

## Consequences
- The contract's `Health.status` enum grows from `[ok]` to `[ok, error]` and a `503` response is added. No database-specific field is exposed, which keeps the deferred "database status" detail out of scope.
- `buildApp` takes a readiness function (default: Mongoose connection state). The existing health test keeps working by injecting a ready probe, and a new test covers the 503 case.

## Recommendation
Adopt alternative B.

## Questions for the owner
1. Confirm that the health status should reflect MongoDB connectivity (reading AC-1 as a requirement, not only a precondition). If not, keep alternative A and the contract unchanged.
   - Owner answer (Gate 2, 2026-12-06, relayed by ceo): confirmed. Health reflects MongoDB connectivity (alternative B).
2. Confirm the unhealthy shape `503 {"status":"error"}`. The spec defines only the healthy response, and the health screen content beyond the `status` field is deferred. This decision adds one status value and one HTTP code, and nothing else.
   - Owner answer (Gate 2, 2026-12-06, relayed by ceo): confirmed. Unhealthy returns `503 {"status":"error"}`. Applied in contracts/openapi.yaml.
