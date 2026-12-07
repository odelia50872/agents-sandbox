Status: Approved
Approved-by: owner, 2026-12-07, relayed by ceo: "Spec 0002 approved."

# 0002 Android Notes Client

## Goal
A native Android client (Kotlin, Jetpack Compose) for the existing notes app that shows server health, lists notes, adds notes and deletes notes whose server-provided `deletable` field is true, working against the existing backend and contract with no changes to either.

## Constraints
- No backend changes and no contract changes. The client uses `contracts/openapi.yaml` (version 0.2.0, base path `/api/v1`) exactly as it is.
- Android only. Native Kotlin with Jetpack Compose.
- All logic and calculations stay on the server. The client only displays what the API returns. In particular the client never computes deletability, note age, ordering or timestamps (ADR 0001, ADR 0002).
- Technical choices (min SDK, server address and cleartext handling, HTTP library, model generation, build tooling, navigation library, project structure) are out of scope for this spec: to be decided in an ADR by the cto.
- The app runs on the Android emulator against the local backend.

## Contract Surface Used
| Purpose | Endpoint | Success | Other statuses used |
|---------|----------|---------|---------------------|
| Health | `GET /api/v1/health` | 200, body `{ "status": "ok" }` | 503, body `{ "status": "error" }` (DB not ready) |
| List notes | `GET /api/v1/notes` | 200, array of Note, newest first, no pagination, empty array when none | none defined |
| Add note | `POST /api/v1/notes`, body `{ "text": string }` | 201, body Note | 400 (text missing or not a string; body unspecified, status code only) |
| Delete note | `DELETE /api/v1/notes/{id}` | 204, no body | 404 (no such note, body unspecified), 409 (note not old, body unspecified) |

Note fields: `id` (opaque string, not parsed by the client), `text` (string), `createdAt` (ISO 8601 UTC with milliseconds), `deletable` (boolean, server-computed).

## User Stories
1. As a user, I want a health screen so that I can see on my phone whether the server is up.
2. As a user, I want to see my notes, newest first, so that I can review what I wrote.
3. As a user, I want to add a note from the app so that I can record information.
4. As a user, I want a delete button only on notes the server says are deletable, so that I cannot try to delete recent notes.

## Acceptance Criteria
Numbering is independent of spec 0001 and uses the prefix AND.

### Health screen
- AND-1: Given the backend returns HTTP 200 with `{ "status": "ok" }` for `GET /api/v1/health`, when the health screen is opened, then it shows an OK status.
- AND-2: Given `GET /api/v1/health` returns HTTP 503, or any non-200 status, or a 200 whose `status` is not `ok`, or the request fails (server unreachable), when the health screen is opened, then it shows a non-OK status and never OK. Not OK is the only failure display on the Health screen: it shows no general error message (the general error message of AND-15 to AND-19 applies to the Notes screen only).

### Notes list
- AND-3: Given the server returns notes for `GET /api/v1/notes`, when the notes screen is opened, then every returned note is displayed, in exactly the order the server returned them (newest first), with no client-side sorting.
- AND-4: Given the server returns an empty array, when the notes screen is opened, then an empty-state message is shown.
- AND-5: Each displayed note shows its `text`.

### Add note
- AND-6: Given the notes screen, when the user enters text and submits the form, then the app sends `POST /api/v1/notes` with body `{ "text": <entered text> }`, and after a 201 response the new note is visible in the list without leaving the screen.
- AND-7: Given the add request succeeded, then the list shown matches what the server returns (the note is shown in the position given by the server, not a client-chosen position).

### Delete note
- AND-8: Given a note whose `deletable` is `true`, then a delete button is shown for it.
- AND-9: Given a note whose `deletable` is `false`, then no delete button is shown for it.
- AND-10: Given the user taps delete on a note with `deletable: true`, then the app sends `DELETE /api/v1/notes/{id}` using the note's `id`, and after a 204 response the note is no longer shown in the list.
- AND-11: The app contains no code path that decides deletability from `createdAt`, the device clock or any other client-side data; the delete button visibility depends only on the `deletable` field (verified by a test where `createdAt` is old but `deletable` is `false`, and the reverse).

### Environment
- AND-12: Given the backend is running locally and the app runs on the Android emulator, then the app reaches the backend and AND-1, AND-3, AND-6 and AND-10 can be demonstrated end to end (the base URL mechanism is to be decided in an ADR by the cto; see "To be decided in ADR").

### Navigation
- AND-13: Given the app is launched, then the Notes screen is shown first, and the user can navigate from it to the Health screen and back to Notes (same as the web client, ADR 0006). The navigation widget itself is not specified.

### Loading and errors
- AND-14: Given a request is in flight to load the health status or the notes list, then a loading indicator is shown on that screen until the request completes.
- AND-15: Given loading the notes list fails (server unreachable, any non-2xx status, including 5xx), when the notes screen is opened or reloaded, then the screen shows one general error message, the same message regardless of the cause.
- AND-16: Given `POST /api/v1/notes` fails (400, 5xx, server unreachable or any other failure), then the Notes screen shows the same general error message as in AND-15.
- AND-17: Given `DELETE /api/v1/notes/{id}` returns 404 or 409, then the Notes screen shows the general error message and also reloads the list from `GET /api/v1/notes`.
- AND-18: Given `DELETE /api/v1/notes/{id}` fails for any other reason (5xx, server unreachable), then the Notes screen shows the general error message.
- AND-19: The general error message is a single message for all failures on a screen; its exact wording is left to implementation and no per-case messages exist.

### Delete confirmation
- AND-20: Given the user taps delete on a note with `deletable: true`, then `DELETE /api/v1/notes/{id}` is sent immediately, with no confirmation dialog.

### Reload behaviour
- AND-21: Given the notes screen is opened, then the list is loaded from `GET /api/v1/notes`. Given an add or delete succeeded, then the list is reloaded from `GET /api/v1/notes` (no client-side list computation).
- AND-22: The Notes and Health screens contain no pull-to-refresh and no refresh button.

### Add form
- AND-23: Given a successful add (201), then the text input is cleared.
- AND-24: Given an add request is in flight, then the Add button is disabled; when the request completes it is enabled again.

### Displayed fields
- AND-25: Each note shows its `text` only; `createdAt` and `id` are not displayed.
- AND-26: Given the user entered text and `POST /api/v1/notes` fails (400, 5xx, server unreachable or any other failure), then the text box still contains exactly the text the user typed.

## Out of Scope
- Any backend or contract change.
- Editing notes, accounts, authentication, pagination, search, filtering, bulk delete, undo (same as spec 0001).
- iOS and any non-Android platform.
- Offline mode, local caching or local persistence of notes (see Assumptions).
- Showing the time until a note becomes deletable (deferred in spec 0001).
- Technical stack choices (min SDK, HTTP library, model generation, build tooling): to be decided in an ADR by the cto.
- Deployment, Play Store release, signing, running against a non-local (remote) backend.
- Accessibility, tablet and landscape layouts, RTL and Hebrew support, localization (not requested).

## Assumptions
All assumptions below were confirmed by the owner on 2026-12-07 ("Assumptions 1-8: all OK").

- ASSUMPTION (confirmed by owner): The UI language is English, as in spec 0001.
- ASSUMPTION (confirmed by owner): The app needs a working network connection to the backend; it does not cache or persist notes and has no offline mode.
- ASSUMPTION (confirmed by owner): The app targets the local development backend only (the Android emulator reaching the host machine); no production or remote server is in scope.
- ASSUMPTION (confirmed by owner): No authentication is used, as in spec 0001 and the contract (`security: []`).
- ASSUMPTION (confirmed by owner): The existing web client's notes screen is currently only a stub (heading only) in `web/src/screens/NotesScreen.tsx`, so "exactly like the web client" is interpreted as exactly like the behaviour defined for the web client in spec 0001 (AC-4, AC-8 to AC-11) and ADR 0002: delete button if and only if `deletable` is `true`. Only the health screen (OK / Not OK, error and unreachable shown as Not OK) and the two-screen navigation (ADR 0006) exist in web code today.
- ASSUMPTION (confirmed by owner): The notes list is fetched in full on screen open and after a successful add or delete by taking what the server returns (a re-fetch of `GET /api/v1/notes` or the 201 and 204 responses), never by client-side computation.
- ASSUMPTION (confirmed by owner): The Android app does not validate note text (no trimming, no length or emptiness checks), because spec 0001 defers text validation and the contract defines only type validation. Whatever the user typed is sent as is.
- ASSUMPTION (confirmed by owner): Behaviour that the contract leaves unspecified (400, 404, 409 bodies) is handled using the status code only.

### Decisions (owner answers, 2026-12-07)
- Navigation: the app opens on Notes, with a way to navigate to Health, same as web (AND-13).
- Errors and loading: one general error message per screen for any failure (server down, 5xx, 400, list load failure); a loading indicator while loading (AND-14 to AND-19). The exact message wording is left to implementation.
- Delete 404/409: show the general error message and reload the list (AND-17).
- Delete confirmation: none; delete immediately (AND-20).
- Fields: text only, no date (AND-25).
- Refresh: no pull-to-refresh and no refresh button; data reloads on screen open and after every add or delete (AND-21, AND-22).
- Add form: clear the text box after a successful add; disable the Add button while sending (AND-23, AND-24).
- Health content: OK / Not OK is enough (AND-1, AND-2).
- Health screen on failure: Not OK only, with no general error message (AND-2).
- Failed add: the text box keeps the text the user typed (AND-26).
- Error message wording: left to implementation (AND-19).
- Timing: proceed now, based on spec 0001 and ADR 0002, without waiting for the web notes screen.
- Contract gaps: (a) accepted, the client does not use server-provided error text, only the general message; (b) accepted, same as web: `deletable` is a snapshot at fetch time, and a note that becomes old while the screen is open shows its delete button only after the next load.

### To be decided in ADR (cto)
- Server address for the emulator and how plain `http://` is allowed, for debug and local use only (owner agreed the cto decides).
- Minimum Android version (owner left it to the cto).

## Open Questions
None.
