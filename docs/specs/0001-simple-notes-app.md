Status: Approved
Approved by the owner on 2026-12-06 (option B), with the deferrals listed under Out of Scope. Status set by pm on the owner's explicit instruction.

# 0001 Simple Notes App

## Goal
A simple notes app with a health-check screen showing server status, a notes list with the ability to add notes, and deletion of notes that is allowed only for "old" notes.

## User Stories
1. As a user, I want a health-check screen so that I can see whether the server is up.
2. As a user, I want to see a list of my notes so that I can review what I wrote.
3. As a user, I want to add a note so that I can record information.
4. As a user, I want to delete an old note so that I can remove notes I no longer need.
5. As a user, I want to be prevented from deleting a note that is not old, so that recent notes are protected.

## Acceptance Criteria

### Health check
- AC-1: Given the server is running and MongoDB is reachable, when the health screen is opened, then it shows an OK status.
- AC-2: Given the server is unreachable or returns an error, when the health screen is opened, then it shows a non-OK (down/error) status instead of OK.
- AC-3: `GET /api/v1/health` returns HTTP 200 and a JSON body containing a status field when the server is healthy.

### Add note
- AC-4: Given the notes screen, when the user submits a valid note, then the note appears in the list without a manual page reload and persists after reload.
- AC-7: Each created note has a server-assigned creation timestamp (createdAt).

### List notes
- AC-8: Given existing notes, when the notes screen is opened, then all notes are listed (full list, no pagination) ordered newest first (descending createdAt).
- AC-9: Given no notes exist, when the notes screen is opened, then an empty-state message is shown.

### Delete note
- AC-10: Given a note whose age is at least one week (7 days, measured from createdAt using server time; a note exactly 7 days old is old), when the user deletes it, then it is permanently removed from the list and from storage. The one-week threshold is fixed and not configurable.
- AC-11: Given a note that is not old (younger than one week), then the delete button is not shown (hidden) in the UI for that note.
- AC-12: Given a delete request through the API for a note that is not old, then the API responds with HTTP 409 and the note is not deleted (it remains in storage).
- AC-13: Given a note id that does not exist, when deletion is requested through the API, then the API responds with a not-found error.
- AC-14: The old-note rule is enforced by the server, not only by the UI: a delete request for a note younger than 7 days is rejected with HTTP 409 regardless of the client.

Note: AC-5 and AC-6 (empty/whitespace-only note and maximum-length validation) were removed because nothing testable is defined without the deferred text validation limits. AC numbers are kept stable; there is no AC-5 or AC-6 in this version.

## Out of Scope
- Editing notes.
- User accounts, authentication and per-user notes.
- Pagination, search, filtering, tags or categories.
- Soft delete / undo / trash.
- Bulk delete.
- Android client.

Deferred: not defined in this version (no behavior is specified or implied for these; to be defined in a future spec version):
- Text validation limits for notes: minimum and maximum length, trimming, rejection of empty or whitespace-only notes, duplicates, and the related validation messages (formerly AC-5 and AC-6, removed).
- The error message and body of the HTTP 409 response (AC-12 and AC-14 define only the status code and non-deletion).
- Showing the user how long until a not-old note becomes deletable.
- Health screen content beyond the defined contract (status field), exact wording, extra information (database status, version, uptime, server time), and refresh behavior (polling or on demand).
- Error and loading behavior in the UI: server down, failed add or delete, a note already deleted by someone else, loading states. This includes the UI error message for deleting a non-existent note (removed from AC-13; only the API not-found response remains).
- A delete confirmation dialog.
- Displaying note creation time to the user (format and timezone).
- Non-functional requirements: accessibility, responsive/mobile layout, RTL/Hebrew support.

## Assumptions
Confirmed by the owner at Gate 1 ("מאשר"). The following are normal spec statements:
- A note has these fields: id (server-generated), text (string), createdAt (server-generated timestamp). No title field and no other metadata.
- There is a single shared notes list with no users, login or authentication.
- Notes cannot be edited after creation.
- The full list is returned without pagination.
- Deletion is a permanent hard delete.
- `GET /api/v1/health` returns HTTP 200 and a JSON status field when the server is healthy.
- The health screen is a separate screen/route from the notes screen in the web client.
- Age of a note is measured from createdAt using server time.
- The web client (React) is the only client.
- The UI language is English.

Owner decisions at Gate 1:
- A note is "old" when it was created one week ago or more (at least 7 days), measured from createdAt; the threshold is fixed.
- For a note that is not old, the delete button is hidden in the UI and the API rejects deletion with HTTP 409.
- The notes list is ordered newest first.

No open assumptions remain.

## Open Questions
None. All previously open questions were either answered by the owner or deferred (see Out of Scope).
