Status: Accepted
Accepted-by: owner, 2026-12-07, relayed by ceo: "ADRs 0008, 0009, 0010 and 0011 accepted."

# 0011 Android test strategy

Date: 2026-12-07
Spec: docs/specs/0002-android-notes-client.md (all acceptance criteria AND-1 to AND-26)
Related: ADR 0007 (test strategy for backend and web), ADR 0008 (stack), ADR 0010 (architecture)

## Context
Each acceptance criterion needs a test. ADR 0007 set the project's spirit: test real behaviour where it matters (real MongoDB for the backend, rendered screens for the web), stub only the boundary, no browser end-to-end tool, and one command runs the tests without manual steps. For Android the boundary is HTTP: the app's correctness depends on the exact requests it sends (method, path, `{ "text": ... }` body, note `id` in the delete path) and on how it reacts to status codes. Instrumented tests (`connectedAndroidTest`) need a running emulator or device, which is slow, manual to start and not available to a headless agent. AND-12 (end-to-end on the emulator against the local backend) is an environment criterion.

## Decision
1. **All automated tests are local JVM tests** in `android/app/src/test`, run by one Gradle task: `:app:testDebugUnitTest`. No emulator is needed.
2. **ViewModel tests (behaviour and HTTP boundary).** JUnit 4 + `kotlinx-coroutines-test`. The ViewModel gets a real generated `DefaultApi` built by the production `ApiFactory` against an OkHttp **MockWebServer** (`mockwebserver3`). Tests enqueue responses (200/201/204/400/404/409/503, malformed body, and a closed server for "unreachable") and assert both the resulting UI state and the recorded request (method, path, body). This covers AND-1, AND-2, AND-3 (list kept in server order), AND-6, AND-7, AND-10, AND-14 to AND-21, AND-23, AND-24 and AND-26 without mocking Retrofit or serialization.
3. **Compose UI tests (rendering).** Compose `ui-test-junit4` (`androidx.compose.ui.test.junit4.v2.createComposeRule`) run on the JVM under **Robolectric**, rendering the stateless screens with fixed UI state. This covers AND-3, AND-4, AND-5, AND-8, AND-9, AND-11 (an old `createdAt` with `deletable: false` shows no button, and a recent `createdAt` with `deletable: true` shows one), AND-13 (Notes first, navigate to Health and back), AND-19, AND-22, AND-24 (button disabled) and AND-25. Robolectric runs at SDK 36 (`src/test/resources/robolectric.properties`: `sdk=36`), the newest level supported by the pinned Robolectric release (ADR 0008).
4. **No instrumented tests** (`androidTest`, `connectedDebugAndroidTest`) and no UI automation on the emulator for this spec.
5. **AND-12 is demonstrated manually** by qa: backend running locally, `installDebug` on the emulator, then AND-1, AND-3, AND-6 and AND-10 shown end to end, with the commands and observed results recorded in the qa REPORT. This is not an automated test.
6. **Contract conformance** is enforced by compilation: the HTTP interface and models are generated from `contracts/openapi.yaml` on every build (ADR 0008), so a contract change that breaks the client fails `assembleDebug` and `testDebugUnitTest`.

## Alternatives Considered
- **A. JVM tests only: MockWebServer for ViewModels, Robolectric for Compose (chosen).**
  Pros: one command, no emulator, runs headless for agents; exercises real Retrofit, OkHttp and kotlinx.serialization against the generated interface; mirrors ADR 0007 (real boundary behaviour, rendered UI, no end-to-end tool). Verified in the ADR 0008 spike (MockWebServer test and two Robolectric Compose tests passed on JDK 25).
  Cons: Robolectric is not a real device (SDK 36 runtime while `targetSdk` is 37); first run downloads the Robolectric Android runtime jar.
- **B. ViewModel tests with a hand-written fake `DefaultApi`.**
  Pros: fastest; no HTTP.
  Cons: does not test the request body, path or status mapping produced by the generated Retrofit interface, which is where client and contract meet.
- **C. Compose UI tests as instrumented tests on the emulator (`connectedDebugAndroidTest`).**
  Pros: real Android runtime.
  Cons: needs an emulator started and booted before every run; slow; not runnable by a headless agent; adds `androidTest` dependencies and a test runner setup for no behaviour that Robolectric cannot cover here.
- **D. Full end-to-end UI automation against the real backend on the emulator.**
  Pros: highest fidelity for AND-12.
  Cons: needs backend, MongoDB and emulator orchestration; out of proportion, the same reason ADR 0007 rejected browser end-to-end tests.

## Consequences
- `android/app/build.gradle.kts` gains test dependencies: JUnit 4, `kotlinx-coroutines-test`, `mockwebserver3`, Robolectric, Compose `ui-test-junit4` (from the Compose BOM), and `debugImplementation` of Compose `ui-test-manifest`; `testOptions.unitTests.isIncludeAndroidResources = true`.
- On JDK 25 Robolectric prints a "restricted method in java.lang.System" warning; it does not fail the build. It can be silenced later with `--enable-native-access=ALL-UNNAMED` in the unit test JVM args.
- The qa REPORT for an Android card includes the real output of `:app:testDebugUnitTest` and `:app:assembleDebug` (ADR 0008 commands); the AND-12 card also includes the manual emulator demonstration.
- Exact test versions are in ADR 0008.

## Recommendation
Adopt alternative A, with AND-12 demonstrated manually.

## Questions for the owner
1. Confirm that no instrumented or emulator UI test is required for this spec, and that AND-12 is demonstrated manually on the emulator by qa (consistent with ADR 0007, question 1).
   Resolved: no automated emulator tests confirmed by the owner 2026-12-07; AND-12 is checked by hand.
