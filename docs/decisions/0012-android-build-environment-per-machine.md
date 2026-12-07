Status: Accepted
Accepted-by: owner, 2026-12-07, relayed by ceo: "I accept ADR 0012."

# 0012 Android build environment per machine

Date: 2026-12-07
Supersedes: ADR 0008 section 6 (Environment) and section 7 (the command prefix line only). All other decisions in ADR 0008 (sections 1-5, the versions, the command table itself, Alternatives, Consequences, Verification) stay Accepted and unchanged.
Related: ADR 0008 (Android stack and build), ADR 0011 (Android test strategy)
Requested by: owner, 2026-12-07, relayed by ceo: "2. (a): have the cto write ADR 0012 as Proposed on this branch, superseding ADR 0008 sections 6 and 7. Stop for my acceptance."

## Context
ADR 0008 was written and verified on one machine. Its section 6 tells every Android command to set `JAVA_HOME` and `ANDROID_HOME` explicitly, and its section 7 fixes a command prefix with that machine's absolute paths (see ADR 0008 sections 6 and 7).

The repository is now shared by two partners, each on her own machine with her own Claude Code session (Project Config > Team and GitHub). Install locations of the JDK and the Android SDK differ per machine, and the emulator AVD name differs too. Machine-specific paths in tracked files are wrong on the other machine and leak one user's local layout into the repository.

Further facts:
- The agent shell does not inherit Windows user-level environment variables (ADR 0008 Context), so each machine needs a reliable way to give the agent shell `JAVA_HOME` and `ANDROID_HOME`.
- Claude Code reads an `env` object from `.claude/settings.local.json` and sets those variables in the shells it starts. That file is git-ignored (root `.gitignore`).
- `android/local.properties` is git-ignored (`android/.gitignore`, ADR 0008 section 1) and is read by AGP for `sdk.dir`.
- Running `gradlew updateDaemonJvm` produced `android/gradle/gradle-daemon-jvm.properties` with `toolchainVersion=25` and foojay download URLs per OS and architecture. The owner has already decided that this file is committed.

## Decision

### 1. Required variables, set per machine
- Every machine that runs Android commands needs:
  - `JAVA_HOME`: a JDK 25. The JDK bundled with Android Studio (`<Android Studio>/jbr`) is recommended, because ADR 0008 was verified with it.
  - `ANDROID_HOME`: an Android SDK that contains at least `platforms/android-37.0` and `build-tools/36.0.0` (ADR 0008 section 2), plus `platform-tools` and `emulator` for the manual AND-12 steps.
- Each partner sets both values on her own machine. Agent shells get them from the git-ignored `.claude/settings.local.json`:
  ```json
  { "env": { "JAVA_HOME": "<path to JDK 25>", "ANDROID_HOME": "<path to Android SDK>" } }
  ```
  The values are the partner's own paths; the shape above is the only part written in tracked documents.
- `android/local.properties` with `sdk.dir=<path to Android SDK>` stays an optional per-machine fallback for Android Studio and plain Gradle runs. It is git-ignored and never committed.
- No machine-specific path appears in any tracked file (CLAUDE.md, agent files, ADRs from this one on, build files, scripts).
- If `JAVA_HOME` or `ANDROID_HOME` is unset in the agent shell, the agent stops and reports `BLOCKED`; it never guesses a path.

### 2. Commands without an export prefix
- The prefix line of ADR 0008 section 7 (`export JAVA_HOME=... ANDROID_HOME=... &&`) is removed. Android commands are run as written in the command table of ADR 0008 section 7 and in Project Config > Commands, and rely on `$JAVA_HOME` and `$ANDROID_HOME` from the environment.
- The command table itself (tasks, `-p android` form, PowerShell equivalent) is unchanged.

### 3. Emulator AVD name is per machine
- The AVD name in the "Start emulator" command (`Medium_Phone_API_37.0`) is an example. Each partner uses the AVD she has (any AVD with API 37 or a compatible image). The emulator is used only for the manual AND-12 check (ADR 0011).

### 4. Gradle daemon JVM criteria committed
- `android/gradle/gradle-daemon-jvm.properties` is committed (owner's decision). It pins the Gradle daemon to Java 25, any vendor (`toolchainVersion=25`, no vendor line).
- On a machine where Gradle finds no matching JDK 25, it may download one through the foojay URLs in that file (network required once). The recommended setup (`JAVA_HOME` = Android Studio `jbr`, a JDK 25) makes the download unnecessary.
- The file is regenerated only with `android/gradlew -p android updateDaemonJvm` and changed only together with an ADR that changes the JDK version.

### 5. Per-machine verification
Each partner verifies her own machine once, from the repository root in Git Bash, with no export prefix:
1. `android/gradlew -p android --version` shows `Launcher JVM: 25...` and a Daemon JVM that is a Java 25 (no longer "no Daemon JVM specified").
2. `android/gradlew -p android :app:testDebugUnitTest` ends with `BUILD SUCCESSFUL`.
The real output is recorded outside this ADR, per machine, as described in the Verification section.

## Alternatives Considered
- **`.claude/settings.local.json` `env` per machine, no paths in tracked files (chosen).** Pros: works for agent shells, which do not inherit Windows user variables; each partner keeps her own paths; nothing machine-specific is committed; one place to change per machine. Cons: each partner must create the file once; Claude Code sessions must be restarted after changing it; humans running Gradle outside Claude Code still need their own environment (Windows variables or `local.properties`).
- **Keep the ADR 0008 export prefix with absolute paths.** Pros: already verified; explicit. Cons: correct on one machine only; publishes one user's local layout; every command line is long and must be edited per machine. Rejected.
- **Export prefix with placeholders (`<JDK path>`) in tracked docs.** Pros: visible in each command. Cons: agents would have to substitute values themselves, which invites guessing; still long command lines. Rejected.
- **Committed `.claude/settings.json` `env` with paths.** Pros: zero setup per machine. Cons: same machine-specific-path problem as the prefix, on a shared tracked file. Rejected.
- **`android/local.properties` as the only mechanism.** Pros: standard Android practice, already git-ignored. Cons: it sets only `sdk.dir`, not `JAVA_HOME`; the emulator and adb commands use `$ANDROID_HOME` directly. Kept as an optional fallback only.
- **Rely only on Gradle toolchain auto-download (no `JAVA_HOME`).** Pros: no JDK setup. Cons: the `gradlew` launcher still needs a Java to start; downloads a JDK per machine; diverges from the verified Android Studio `jbr`. Not chosen as the primary path; the committed daemon criteria allow it as a safety net.
- **Not committing `gradle-daemon-jvm.properties`.** Pros: one fewer generated file. Cons: the daemon runs on whatever Java the launcher uses, so a machine with an older `JAVA_HOME` builds with a JDK that ADR 0008 never verified. Rejected (owner's decision).
- **Pinning a JDK vendor in the daemon criteria (for example JetBrains).** Pros: closer to the verified JDK. Cons: fails or forces a download on machines with another JDK 25 vendor. Not chosen.

## Consequences
- ADR 0008 sections 6 and 7 (prefix line) are superseded. With the owner's approval (2026-12-07) a pointer line was added under ADR 0008's status line in the same pull request: `Partially superseded by ADR 0012 (docs/decisions/0012-android-build-environment-per-machine.md): section 6 and the command prefix line of section 7.`
- CLAUDE.md Project Config already describes per-machine `JAVA_HOME` / `ANDROID_HOME` and Android commands without a prefix on branch `process-github-two-person-workflow`; it should reference this ADR once accepted. That is a process change for the owner, not part of this file.
- Each partner must create `.claude/settings.local.json` with her `env` values and run the verification in Decision section 5 before running Android cards.
- `android/gradle/gradle-daemon-jvm.properties` becomes a tracked file; on machines without a JDK 25 the first build may download one from foojay (network required once).
- ADR 0008's Context and Verification sections keep their recorded machine facts and output as a historical record; they are not instructions.

## Verification
Each partner runs the two commands in Decision section 5 on her own machine after `.claude/settings.local.json` is in place. The check output is recorded outside this ADR: the owner's in the description of the pull request that introduces this ADR, and the second partner's as a comment on that pull request once she sets up her machine. Each record identifies the machine by GitHub user, not by local paths.

## Recommendation
Accept this ADR: per-machine `JAVA_HOME` and `ANDROID_HOME` through `.claude/settings.local.json` `env`, Android commands without a prefix, AVD name as a per-machine example, committed daemon JVM criteria for Java 25 any vendor, and a two-command verification per machine.

## Questions for the owner
1. Accept ADR 0012 as written (supersedes ADR 0008 section 6 and the section 7 prefix line only)?
   Resolved 2026-12-07: accepted ("I accept ADR 0012.")
2. After acceptance, approve adding a pointer line under the status of ADR 0008 (`Partially superseded by: ADR 0012 ...`)?
   Resolved 2026-12-07: yes, pointer added under ADR 0008's status line in the same PR
3. Where should each partner's verification output be recorded: in this ADR's Verification section or only in the PR description?
   Resolved 2026-12-07: verification output goes in the PR description (owner) and a PR comment (second partner), not in this ADR
