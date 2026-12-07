Status: Accepted
Accepted-by: owner, 2026-12-07, relayed by ceo: "ADRs 0008, 0009, 0010 and 0011 accepted."
Partially superseded by ADR 0012 (docs/decisions/0012-android-build-environment-per-machine.md): section 6 and the command prefix line of section 7.

# 0008 Android client stack, model generation and build

Date: 2026-12-07
Spec: docs/specs/0002-android-notes-client.md (constraints; "To be decided in ADR": minimum Android version; out-of-scope list of technical choices)
Related: ADR 0009 (server address and cleartext), ADR 0010 (architecture and navigation), ADR 0011 (tests)

## Context
Spec 0002 adds a native Android client (Kotlin, Jetpack Compose) for the existing API, with no backend and no contract changes. Android is not yet in the Project Config. The owner asked for an ADR that fixes the Android stack: minimum SDK, HTTP library, how Kotlin models are generated from `contracts/openapi.yaml`, the folder name `android/`, and the build and test commands. The owner also required that the Gradle and Android Gradle Plugin (AGP) versions support the local JDK 25 (bundled with Android Studio) and that this be verified with a real build.

Machine facts (verified by the ceo, 2026-12-07): JDK `C:\Program Files\Android\Android Studio\jbr` (OpenJDK 25.0.4.1); `ANDROID_HOME=C:\Users\odeli\AppData\Local\Android\Sdk` with `platforms/android-37.0`, `build-tools/36.0.0`, emulator, platform-tools and the AVD `Medium_Phone_API_37.0`. `JAVA_HOME` and `ANDROID_HOME` are set at Windows user level but are not inherited by the agents' shell.

Hard constraint from the spec: the client contains no business logic (it never computes `deletable`, never sorts, never validates text). The contract is OpenAPI 3.1.0, version 0.2.0.

## Decision

### 1. Folder and relation to npm
- The Android project lives in `android/` at the repository root, as a standalone Gradle build with its own Gradle wrapper (`android/gradlew`, `android/gradlew.bat`, `android/gradle/wrapper/`). One application module `:app`.
- `android/` is **not** an npm workspace. Root `npm install`, `npm test` and `npm run build` stay unchanged and do not build or test Android, so backend and web work never needs a JDK or the Android SDK. Android has its own commands (table below).
- `android/.gitignore` ignores `.gradle/`, `build/`, `app/build/`, `local.properties`, `.idea/`, `.kotlin/` and `*.iml`. The wrapper jar `android/gradle/wrapper/gradle-wrapper.jar` is committed.

### 2. Versions (all resolved from Google Maven, Maven Central, the Gradle Plugin Portal and services.gradle.org on 2026-12-07, and built in the spike)
| Component | Version | Notes |
|-----------|---------|-------|
| JDK (runs Gradle and compiles) | 25.0.4.1 (Android Studio `jbr`) | `JAVA_HOME` set explicitly in every command |
| Gradle wrapper | 9.9.3 (`-bin`, `distributionSha256Sum=4f2135b741f272acc88c168a52202a0a63fceee0cd61ee753da79694cd2b1e4b`) | current Gradle release |
| Android Gradle Plugin `com.android.application` | 9.5.3 | latest stable AGP; built-in Kotlin support (no `org.jetbrains.kotlin.android` plugin applied in `:app`) |
| Kotlin Gradle plugin | 2.5.0 | declared `apply false` in the root build so it replaces AGP's default KGP 2.2.10 (verified: `kotlin-gradle-plugin:2.2.10 -> 2.5.0`) |
| Compose compiler plugin `org.jetbrains.kotlin.plugin.compose` | 2.5.0 | same version as Kotlin |
| Serialization plugin `org.jetbrains.kotlin.plugin.serialization` | 2.5.0 | same version as Kotlin |
| Java source/target compatibility | 17 | bytecode level; compiled by JDK 25 |
| `compileSdk` / `targetSdk` | 37 / 37 | resolves to the installed `platforms/android-37.0` (Android 17) |
| `minSdk` | 26 (Android 8.0) | see section 4 |
| Compose BOM | 2026.09.00 (Compose UI/Foundation 1.12.1, Material 3 1.4.0) | newest BOM that compiles against `android-37.0`; see Alternatives |
| `androidx.activity:activity-compose` | 1.13.0 | |
| `androidx.lifecycle:lifecycle-viewmodel-compose`, `lifecycle-runtime-compose`, `lifecycle-viewmodel-navigation3` | 2.11.1 | |
| `androidx.navigation3:navigation3-runtime`, `navigation3-ui` | 1.2.2 | ADR 0010 |
| `com.squareup.retrofit2:retrofit`, `converter-kotlinx-serialization` | 3.0.0 | HTTP interface |
| `com.squareup.okhttp3:okhttp` | 5.5.1 | HTTP transport |
| `org.jetbrains.kotlinx:kotlinx-serialization-json` | 1.13.0 | JSON |
| OpenAPI Generator Gradle plugin `org.openapi.generator` | 7.28.0 | model and interface generation |
| Test: `junit:junit` | 4.13.2 | |
| Test: `org.jetbrains.kotlinx:kotlinx-coroutines-test` | 1.11.0 | |
| Test: `com.squareup.okhttp3:mockwebserver` | 5.5.1 | package `mockwebserver3` |
| Test: `org.robolectric:robolectric` | 4.18.1 | runs at `sdk=36` (ADR 0011) |
| Test: Compose `ui-test-junit4`, `ui-test-manifest` | from the Compose BOM | |

All versions are kept in `android/gradle/libs.versions.toml` (Gradle version catalog). Repositories: `google()`, `mavenCentral()`, and `gradlePluginPortal()` for plugins only; `RepositoriesMode.FAIL_ON_PROJECT_REPOS`.

### 3. HTTP and JSON
- Retrofit 3 over OkHttp 5, with kotlinx.serialization as the converter (`Json { ignoreUnknownKeys = true }`, one shared instance). Suspend functions returning `retrofit2.Response<T>`, so the app reads the HTTP status code directly (204, 400, 404, 409, 503) without exceptions for non-2xx.
- One `ApiFactory.create(baseUrl)` builds the client; it is used by the app with `BuildConfig.BASE_URL` (ADR 0009) and by tests with a MockWebServer URL.

### 4. Minimum Android version
`minSdk = 26` (Android 8.0). It is accepted by every chosen library (the spike's `checkDebugAarMetadata` and manifest merge passed), covers practically all devices in use, and is far below the emulator's API 37. Nothing in the spec needs a newer API.

### 5. Model generation from `contracts/openapi.yaml`
- The OpenAPI Generator Gradle plugin, generator `kotlin`, library `jvm-retrofit2`, runs as task `:app:openApiGenerate` with input `../contracts/openapi.yaml` (relative to `android/`), so the contract file in the repository is the only source.
- Options: `serializationLibrary=kotlinx_serialization`, `useCoroutines=true`, `dateLibrary=string`, `sourceFolder=src/main/kotlin`; packages `com.sbx.notes.api` (interface) and `com.sbx.notes.api.model` (models). Global properties limit output to models, APIs and the one supporting file the interface imports: `models=""`, `apis=""`, `supportingFiles=CollectionFormats.kt`, `modelDocs=false`, `apiDocs=false`, `modelTests=false`, `apiTests=false`.
- Output for contract 0.2.0 (verified): `DefaultApi` with `getHealth(): Response<Health>`, `listNotes(): Response<List<Note>>`, `createNote(NoteCreate): Response<Note>`, `deleteNote(id: String): Response<Unit>`; models `Note(id: String, text: String, createdAt: String, deletable: Boolean)`, `Health(status: Health.Status)` with enum `ok`/`error`, `NoteCreate(text: String)`. `dateLibrary=string` keeps `createdAt` an opaque string, which supports the rule that the client never computes with timestamps.
- Generated code is written to `android/app/build/generated/openapi` and is **not committed**. It is added to the variant sources with the AGP Variant API (`androidComponents.onVariants { it.sources.kotlin?.addStaticSourceDirectory(...) }`; AGP 9 rejects Provider-based `sourceSets` directories), and `preBuild` depends on `openApiGenerate`, so every build regenerates from the current contract.
- **Contract drift:** because generation runs on every build, the client can never silently use an older contract. A breaking contract change (renamed or removed field or operation) fails compilation. Verified in the spike: a copy of the contract with `deletable` renamed to `removable` (the repository contract was not touched) failed `assembleDebug` with `e: ... NoteRow.kt:13:18 Unresolved reference 'deletable' on receiver of type 'Note'.` Additive server fields do not break parsing (`ignoreUnknownKeys = true`).

### 6. Environment
- Every Android command sets `JAVA_HOME` to the Android Studio `jbr` and `ANDROID_HOME` to the SDK explicitly, because the agent shell does not inherit them. Alternatively a developer may create the git-ignored `android/local.properties` with `sdk.dir=C:\\Users\\odeli\\AppData\\Local\\Android\\Sdk`.
- The first build downloads the Gradle distribution and dependencies to `~/.gradle` (network required once).

### 7. Commands (run from the repository root, Git Bash)
Prefix for every command: `export JAVA_HOME="/c/Program Files/Android/Android Studio/jbr" ANDROID_HOME="/c/Users/odeli/AppData/Local/Android/Sdk" &&`
| Purpose | Command |
|---------|---------|
| Gradle and JVM versions | `android/gradlew -p android --version` |
| Generate models and API interface | `android/gradlew -p android :app:openApiGenerate` |
| Build (debug APK) | `android/gradlew -p android :app:assembleDebug` |
| Unit and Compose tests (JVM) | `android/gradlew -p android :app:testDebugUnitTest` |
| Instrumented tests | none (ADR 0011) |
| Start emulator (manual, AND-12 only) | `"$ANDROID_HOME/emulator/emulator" -avd Medium_Phone_API_37.0` |
| Install on running emulator | `android/gradlew -p android :app:installDebug` |
| Launch app | `"$ANDROID_HOME/platform-tools/adb" shell am start -n com.sbx.notes/.MainActivity` |

PowerShell equivalent: `android\gradlew.bat -p android <task>` with `$env:JAVA_HOME` and `$env:ANDROID_HOME` set.
After acceptance, the ceo proposes the matching Project Config update in `CLAUDE.md` (android platform active, directory `android/`, agent android-dev, these commands) on a `process-` branch; this ADR does not change `CLAUDE.md`.

## Alternatives Considered
- **Gradle 9.9.3 + AGP 9.5.3 + Kotlin 2.5.0 on JDK 25 (chosen).** Pros: current stable releases; builds and tests green on JDK 25 (Verification). Cons: AGP 9 is a major line with stricter APIs (the Provider-based `sourceSets` call failed and was replaced by the Variant API).
- **AGP 9.5.3 with its default bundled KGP 2.2.10.** Pros: one fewer declared plugin. Cons: an older Kotlin than the compose and serialization plugins we declare; declaring KGP 2.5.0 aligns all three Kotlin plugins. Not chosen.
- **Compose BOM 2026.12.00 (Compose 1.13.1) or 2026.11.01 (Compose 1.13.0).** Tried first; `checkDebugAarMetadata` failed: `Dependency 'androidx.compose.ui:ui-android:1.13.1' requires libraries and applications that depend on it to compile against version 37.1 or later of the Android APIs. :app is currently compiled against android-37.0.` (same for foundation, foundation-layout and animation). It needs SDK Platform 37.1+, which is not installed. Rejected for now; see Questions for the owner.
- **Committing generated models.** Pros: visible in review; build does not need the generator. Cons: generated code can drift from the contract unless a separate check runs; adds noise to diffs. Rejected in favour of build-time generation, which makes drift a compile error.
- **Hand-written Kotlin models and Retrofit interface.** Pros: no generator. Cons: duplicates the contract by hand; drift found only at runtime. Rejected (the owner asked for generation).
- **Generate models only, hand-write the Retrofit interface.** Pros: smaller generated surface. Cons: paths and methods (for example `notes/{id}`) can drift from the contract. Rejected.
- **OpenAPI Generator `jvm-ktor` library with Ktor client.** Pros: Kotlin-first HTTP client. Cons: generated client brings its own infrastructure (ApiClient, HttpResponse wrappers) and more supporting files; Retrofit's `Response<T>` is simpler for status-only error handling. Not chosen.
- **Moshi or Gson instead of kotlinx.serialization.** Pros: mature. Cons: kotlinx.serialization is compile-time (no reflection), is also used for Navigation 3 keys, and is supported directly by the generator and by Retrofit 3. Not chosen.
- **Making `android/` part of root `npm test` / `npm run build`.** Pros: one command for everything. Cons: every backend or web run would require a JDK, the Android SDK and minutes of Gradle work; failures in one platform would block the others. Rejected.
- **minSdk 24 or 21.** Pros: older devices. Cons: no requirement for them; some current AndroidX libraries are raising their own minimums. **minSdk 30+:** no benefit for this app. Not chosen.

## Consequences
- New top-level folder `android/` owned by android-dev; the cto keeps `contracts/openapi.yaml` as the single source and Android picks up contract changes on the next build.
- `CLAUDE.md` Project Config must be updated (platform android active, `android/`, commands above). This needs the owner's approval as a process change.
- The OpenAPI Generator prints `OpenAPI 3.1 support is still in beta`; generation for this contract is correct (output listed above). Unsupported 3.1 features used in future contract versions would surface at build time.
- Warnings seen on green builds, none fatal: the OpenAPI Generator plugin 7.28.0 calls the deprecated `Configuration.setVisible` (removal planned for Gradle 11; traced to `OpenApiGeneratorPlugin.kt:70`); Robolectric prints a JDK 25 "restricted method" warning (ADR 0011); `androidx.compose.ui.test.junit4.createComposeRule` is deprecated in favour of `androidx.compose.ui.test.junit4.v2.createComposeRule`, which the tests use.
- The first build on a machine downloads the Gradle distribution, AGP, all dependencies and the Robolectric Android runtime (several hundred MB, cached in `~/.gradle` and `~/.m2`); later builds work from the cache.

## Verification
Result: **pass** on 2026-12-07, JDK 25.0.4.1.

A throwaway spike was built outside the repository in `C:\Users\odeli\AppData\Local\Temp\claude\s\160093297593\scratchpad\android-spike` with exactly the versions in section 2 and the generation settings in section 5. Its only deviation from the decided layout: the contract path is passed as the Gradle property `sbx.contract=c:/Users/odeli/agents-sandbox/contracts/openapi.yaml` (the spike is not next to `contracts/`); the repository contract was read, never changed. Spike contents: `MainActivity` with Navigation 3 (`NavDisplay`, two `NavKey`s, saveable-state and ViewModel-store entry decorators, a ViewModel created via `viewModelFactory`), a `NoteRow` composable whose Delete button depends only on `note.deletable`, the `ApiFactory`, the debug-only network security config (ADR 0009), one MockWebServer test against the generated `DefaultApi`, and two Robolectric Compose tests (old `createdAt` + `deletable: false` shows no Delete button; recent `createdAt` + `deletable: true` shows it). The Gradle wrapper was created by the checksum-verified Gradle 9.9.3 distribution (`sha256 4f2135b741f272acc88c168a52202a0a63fceee0cd61ee753da79694cd2b1e4b`). Final run after `./gradlew clean`:

```
$ export JAVA_HOME="/c/Program Files/Android/Android Studio/jbr" ANDROID_HOME="/c/Users/odeli/AppData/Local/Android/Sdk"
$ ./gradlew --version
------------------------------------------------------------
Gradle 9.9.3
------------------------------------------------------------

Build time:    2026-11-27 14:04:14 UTC
Revision:      0dd6ee0b627383856db81ba6635c3fc6718160ce

Kotlin:        2.4.21
Groovy:        4.0.33
Ant:           Apache Ant(TM) version 1.10.17 compiled on April 6 2026
Launcher JVM:  25.0.4.1 (JetBrains s.r.o. 25.0.4.1+-16960414-b635.79)
Daemon JVM:    C:\Program Files\Android\Android Studio\jbr (no Daemon JVM specified, using current Java home)
OS:            Windows 11 10.0 amd64
```
(`Kotlin: 2.4.21` is Gradle's embedded Kotlin for build scripts, not the project's Kotlin. `./gradlew buildEnvironment` showed `com.android.tools.build:gradle:9.5.3`, `org.jetbrains.kotlin:kotlin-gradle-plugin:2.2.10 -> 2.5.0`, `org.openapitools:openapi-generator-gradle-plugin:7.28.0`.)

```
$ ./gradlew :app:openApiGenerate
> Task :app:openApiGenerate
OpenAPI 3.1 support is still in beta. To report an issue related to 3.1 spec, please kindly open an issue in the Github repo: https://github.com/openAPITools/openapi-generator.
Successfully generated code to C:\Users\odeli\AppData\Local\Temp\claude\s\160093297593\scratchpad\android-spike\app\build\generated\openapi
BUILD SUCCESSFUL in 7s
1 actionable task: 1 executed
```
Generated files: `com/sbx/notes/api/DefaultApi.kt`, `com/sbx/notes/api/infrastructure/CollectionFormats.kt`, `com/sbx/notes/api/model/Health.kt`, `Note.kt`, `NoteCreate.kt`.

```
$ ./gradlew :app:assembleDebug
> Task :app:packageDebug
> Task :app:createDebugApkListingFileRedirect
> Task :app:assembleDebug
BUILD SUCCESSFUL in 2m 9s
39 actionable tasks: 38 executed, 1 up-to-date
```
Output: `app/build/outputs/apk/debug/app-debug.apk` (12,581,044 bytes). The debug merged manifest contains `networkSecurityConfig="@xml/network_security_config"`; the release merged manifest (`:app:processReleaseMainManifest`) contains no `networkSecurityConfig`.

```
$ ./gradlew :app:testDebugUnitTest
> Task :app:testDebugUnitTest
WARNING: A restricted method in java.lang.System has been called
WARNING: java.lang.System::load has been called by org.robolectric.nativeruntime.DefaultNativeRuntimeLoader in an unnamed module
WARNING: Use --enable-native-access=ALL-UNNAMED to avoid a warning for callers in this module
WARNING: Restricted methods will be blocked in a future release unless native access is enabled
BUILD SUCCESSFUL in 1m 34s
33 actionable tasks: 11 executed, 22 up-to-date
```
JUnit XML results: `com.sbx.notes.ApiContractTest tests="1" skipped="0" failures="0" errors="0"`; `com.sbx.notes.NoteRowTest tests="2" skipped="0" failures="0" errors="0"`.

Failed attempts during the spike, recorded for the record:
1. Compose BOM 2026.12.00: `Execution failed for task ':app:checkDebugAarMetadata'` with `Dependency 'androidx.compose.ui:ui-android:1.13.1' requires ... compile against version 37.1 or later of the Android APIs. :app is currently compiled against android-37.0.` Fixed by BOM 2026.09.00 (Alternatives).
2. `android.sourceSets["main"].kotlin.srcDir(<Provider>)`: `Error : You cannot add Provider instances to the Android SourceSet API.` (AGP 9). Fixed by the Variant API (section 5).
3. A first generation with only `models` and `apis` produced a `DefaultApi.kt` that imports `com.sbx.notes.api.infrastructure.CollectionFormats.*` without generating that file, so `supportingFiles=CollectionFormats.kt` was added before compiling.
4. The `-p` form used in section 7 was also checked from the parent folder: `android-spike/gradlew -p android-spike :app:testDebugUnitTest` -> `BUILD SUCCESSFUL in 8s`.
Not done: the emulator was not started and the APK was not installed (AND-12 is demonstrated by qa per ADR 0011).

## Recommendation
Adopt the versions, folder, generation approach and commands above.

## Questions for the owner
1. Compose BOM: stay on the verified BOM 2026.09.00 (Compose 1.12.1) with the installed SDK Platform 37.0 (recommended), or install SDK Platform 37.1 or newer in Android Studio's SDK Manager so the latest BOM 2026.12.00 (Compose 1.13.1) can be used? The second option changes the installed SDK and needs a new verification build.
   Resolved: stay on BOM 2026.09.00 with SDK Platform 37.0, as decided by the owner 2026-12-07.
2. Approve the follow-up Project Config change in `CLAUDE.md` (android platform active, `android/`, commands in section 7) once this ADR is accepted.
   Resolved: the owner asked for the Project Config update on branch `docs-0002-android-client`, together with spec 0002 and ADRs 0008-0011 (2026-12-07).
