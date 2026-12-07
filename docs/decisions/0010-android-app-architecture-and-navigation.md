Status: Accepted
Accepted-by: owner, 2026-12-07, relayed by ceo: "ADRs 0008, 0009, 0010 and 0011 accepted."

# 0010 Android app architecture, state and navigation

Date: 2026-12-07
Spec: docs/specs/0002-android-notes-client.md (AND-1 to AND-26, constraint "All logic and calculations stay on the server")
Related: ADR 0001, ADR 0002, ADR 0006 (web routing), ADR 0008 (stack), ADR 0011 (tests)

## Context
The app has two screens: Notes (first screen: list, add form, delete buttons) and Health (OK / Not OK). The user navigates from Notes to Health and back (AND-13, same as the web client, ADR 0006). The client must contain no business logic: it never computes `deletable`, never sorts, never validates note text, and never parses `createdAt` or `id`. Each screen shows a loading indicator while its request is in flight (AND-14) and one general error message on any failure (Notes only, AND-15 to AND-19); the list is reloaded from the server on screen open and after every successful add or delete (AND-21). The HTTP interface and models are generated from the contract (ADR 0008).

## Decision
1. **Structure.** One Gradle module `:app`, one activity (`MainActivity`), package root `com.sbx.notes` (also the `applicationId` and `namespace`). Packages:
   - `com.sbx.notes.api` and `com.sbx.notes.api.model`: generated code only (ADR 0008), never edited by hand.
   - `com.sbx.notes.data`: `ApiFactory` (builds the generated `DefaultApi` from a base URL with Retrofit, OkHttp and the shared `Json` instance).
   - `com.sbx.notes.ui.notes`: `NotesViewModel`, `NotesUiState`, `NotesScreen`.
   - `com.sbx.notes.ui.health`: `HealthViewModel`, `HealthUiState`, `HealthScreen`.
   - `com.sbx.notes.ui.navigation`: navigation keys and the `NavDisplay` setup.
2. **State.** Each screen has one AndroidX `ViewModel` that exposes a single immutable `StateFlow<UiState>` and receives the generated `DefaultApi` through its constructor. Screens are stateless composables `(state, callbacks)`; the screen-level wrapper collects the flow with `collectAsStateWithLifecycle`. The text typed into the add form is held in the Notes UI state, so it survives a failed add (AND-26) and is cleared only after a 201 (AND-23).
3. **No business logic in the client.**
   - The notes list in UI state is exactly the `List<Note>` returned by `GET /notes`; it is never sorted, filtered, merged or edited locally. After a successful add (201) or delete (204) the ViewModel reloads with `GET /notes` and replaces the list (AND-7, AND-10, AND-21); the 201 body is not inserted into the list.
   - The delete button is rendered if and only if `note.deletable` is `true`; `createdAt` is a `String` in the generated model (ADR 0008) and is never parsed or displayed.
   - The add request sends the typed text unchanged (no trimming or emptiness check).
   - Outcomes are decided by HTTP status only: Health is OK only for 200 with `status == ok` (ADR 0003); everything else (non-200, IOException, body that does not deserialize) is Not OK. On Notes, any non-2xx or exception sets the single general error flag; for `DELETE` 404 or 409 the ViewModel also reloads the list (AND-17).
4. **Dependency wiring.** Manual: `MainActivity` creates one `DefaultApi` from `BuildConfig.BASE_URL` (ADR 0009) and passes it to ViewModels through `viewModelFactory { initializer { ... } }`. No DI framework.
5. **Navigation.** Jetpack **Navigation 3** (`androidx.navigation3`) with two `@Serializable` `NavKey` objects, `Notes` and `Health`. The back stack starts as `[Notes]` (AND-13); a "Health" action on Notes pushes `Health`; system back (and a "Notes" action on Health) pops it. `NavDisplay` uses `rememberSaveableStateHolderNavEntryDecorator()` and `rememberViewModelStoreNavEntryDecorator()` (`androidx.lifecycle:lifecycle-viewmodel-navigation3`) so each entry owns its ViewModel. The Health ViewModel is created each time Health is opened, so it reloads on every open. The Notes entry (and its ViewModel) stays on the back stack while Health is shown; the Notes entry content asks its ViewModel to load each time it enters composition (for example a `LaunchedEffect(Unit)` in the entry), so "loaded on screen open" (AND-21) also holds after returning from Health, matching the web behaviour where the route remounts. A configuration change also triggers a reload, which is harmless because the list is always the server's.
6. **UI kit.** Material 3 composables only. No pull-to-refresh and no refresh button (AND-22). No confirmation dialog for delete (AND-20).

## Alternatives Considered
- **Navigation A. Navigation 3 (chosen).**
  Pros: current Jetpack navigation library for Compose; the back stack is a plain observable list the app owns, easy to reason about and test; per-entry ViewModel scoping through the lifecycle decorator; verified to compile in the ADR 0008 spike.
  Cons: newer API with fewer examples than Navigation 2.
- **Navigation B. Navigation Compose 2.x (`NavHost`, type-safe routes).**
  Pros: mature, widely documented.
  Cons: Google positions Navigation 3 as the successor for Compose; route graph and `NavController` add indirection for two screens.
- **Navigation C. Hand-written state switch (`var screen by remember`) plus `BackHandler`.**
  Pros: no dependency.
  Cons: custom back handling, state saving and ViewModel scoping; the same "reinvent the router" cost that ADR 0006 rejected for the web.
- **State A. ViewModel + StateFlow with stateless screens (chosen).**
  Pros: standard Android architecture; survives configuration changes; logic is testable on the JVM without UI; screens are testable with fixed state.
  Cons: some boilerplate per screen.
- **State B. State and requests directly inside composables (`LaunchedEffect`, `remember`).**
  Pros: less code.
  Cons: requests restart on rotation; behaviour can only be tested through the UI.
- **State C. A repository layer between ViewModels and the generated API.**
  Pros: common layering.
  Cons: with no caching, mapping or business logic in the client it would only forward calls; it adds code without behaviour. The generated `DefaultApi` interface is already the seam for tests.
- **DI A. Manual wiring (chosen)** versus **DI B. Hilt or Koin.**
  Hilt/Koin pros: scales to many dependencies. Cons: annotation processing or a runtime container for a single dependency (`DefaultApi`); rejected as disproportionate.

## Consequences
- Every behaviour in AND-1 to AND-26 lives either in a ViewModel (requests, status handling, reload, input text, in-flight flags) or in a stateless screen (rendering only), which maps directly to the two test levels in ADR 0011.
- Reviewers can check the "no business logic" constraint mechanically: no `sorted`, `sortedBy`, `filter` on notes, no date or time APIs, no `trim` on input, and the delete button condition reads only `note.deletable`.
- Adding a screen means adding one `NavKey`, one entry and one ViewModel.

## Recommendation
Adopt Navigation A, State A and DI A.

## Questions for the owner
1. The package and application id `com.sbx.notes` is proposed (derived from the card prefix). Confirm or name another id. It has no external effect because Play Store release is out of scope.
   Resolved: `com.sbx.notes` confirmed by the owner 2026-12-07.
