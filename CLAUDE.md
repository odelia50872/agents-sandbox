# CLAUDE.md

This repository is driven by a team of Claude Code agents (`.claude/agents/`) using Spec-Driven Development.
The main session runs as the `ceo` agent (set by `"agent": "ceo"` in `.claude/settings.json`, or `claude --agent ceo`).
If the session is not running as `ceo`, read `.claude/agents/ceo.md` and act by it.

Agent files are generic. Everything project-specific lives in **Project Config** below. Agents must read it before acting.

---

## Project Config

### Identity
- Project name: Agents Sandbox
- Card ID prefix: `SBX` (cards are named `SBX-NNN <title>`, e.g. `SBX-001 Health endpoint`)

### Stack
- Backend: Node.js + TypeScript + Fastify + MongoDB (Mongoose). Tests: Vitest.
- Web: React + TypeScript (Vite).
- Android: Kotlin + Jetpack Compose, Gradle build in `android/` (models and API interface generated from `contracts/openapi.yaml`). Tests on the JVM: JUnit + MockWebServer + Robolectric. See ADRs 0008-0011 (`docs/decisions/0008-android-stack-and-build.md`, `0009-android-server-address-and-cleartext.md`, `0010-android-app-architecture-and-navigation.md`, `0011-android-test-strategy.md`).

### Repository Layout (npm workspaces)
| Path | Purpose | Owner agent |
|------|---------|-------------|
| `backend/` | API server | backend-dev |
| `web/` | Web client | web-dev |
| `android/` | Android client (Gradle project, not an npm workspace) | android-dev |
| `contracts/openapi.yaml` | API contract (REST, base path `/api/v1`) | cto |
| `docs/specs/` | Feature specs (`NNNN-title.md`) | pm |
| `docs/decisions/` | ADRs (`NNNN-title.md`) | cto |
| `docs/reports/` | Reports (adoption, audits) | pm, cto |

### Platforms
| Platform | Directory | Agent | Active |
|----------|-----------|-------|--------|
| backend | `backend/` | backend-dev | yes |
| web | `web/` | web-dev | yes |
| android | `android/` | android-dev | yes |

### Commands
| Purpose | Command |
|---------|---------|
| Install | `npm install` |
| Start MongoDB | `docker compose up -d` |
| Build all | `npm run build` |
| Test all | `npm test` |
| Test backend | `npm test -w backend` |
| Run backend (dev) | `npm run dev -w backend` |
| Run web (dev) | `npm run dev -w web` |
| Lint contract | `npx @redocly/cli lint contracts/openapi.yaml` |
| Test hooks | `node --test .claude/hooks/report-guard.test.mjs` |
| Android: generate models and API interface | `android/gradlew -p android :app:openApiGenerate` |
| Android: build (debug APK) | `android/gradlew -p android :app:assembleDebug` |
| Android: unit and Compose tests (JVM) | `android/gradlew -p android :app:testDebugUnitTest` |
| Android: start emulator (manual, AND-12 only) | `"$ANDROID_HOME/emulator/emulator" -avd Medium_Phone_API_37.0` |
| Android: install on running emulator | `android/gradlew -p android :app:installDebug` |
| Android: launch app | `"$ANDROID_HOME/platform-tools/adb" shell am start -n com.sbx.notes/.MainActivity` |

Android commands run from the repository root in Git Bash and need `JAVA_HOME` and `ANDROID_HOME`, which the agent shell does not inherit.
Prefix every Android command with: `export JAVA_HOME="/c/Program Files/Android/Android Studio/jbr" ANDROID_HOME="/c/Users/odeli/AppData/Local/Android/Sdk" &&` (ADR 0008).
Root `npm test` and `npm run build` do not include Android; run the Android commands separately.

Environment variables: see `.env.example`. Never commit `.env`.

### Trello
- Board: "Agents Sandbox" — https://trello.com/b/SFKQTpNC/agents-sandbox
- Lists (fixed, never create others): `Backlog`, `Spec & Design`, `Ready`, `In Progress`, `Code Review & Test`, `Done`, `Blocked`
- Labels (created manually by the owner): `pm`, `cto`, `backend`, `web`, `android`, `qa`, `decision`

### Git
- Main branch: `main`. No direct work on `main`.
- Branch per card: `card/<CARD-ID>-<short-slug>` (e.g. `card/SBX-001-health-endpoint`), written in the card.
- Commit message: `<CARD-ID>: <imperative summary>`.
- No `git push` and no merge without the owner's explicit approval.
- Card branch base: `main`. If a dependency card is `Done` but not merged yet, branch from that dependency branch's
  last commit; the ceo names the base commit in the dev brief and on the card. Merge in dependency order.
- Parallel devs: the first dev works in the repo root; each additional parallel dev works in a worktree the ceo creates:
  `git worktree add .claude/worktrees/<CARD-ID> -b <branch> <base>` (`.claude/worktrees/` is git-ignored).
  After the merge the ceo removes it from the repo root: `git worktree remove .claude/worktrees/<CARD-ID>`, never from a shell inside it.
- Merge (owner approval only): `git merge --ff-only <branch>`; if that fails, `git merge --no-ff -m "<CARD-ID>: Merge <summary> into main"`.
  After every merge run Test all and Build all on `main` and report the real output.
- `package-lock.json`: only a card that adds or removes a dependency changes it. On a merge conflict in it:
  `git checkout --ours package-lock.json`, `npm install`, then Test all and Build all; commit the merge only if both pass.
- Process changes (agent files, CLAUDE.md, settings): branch `process-<slug>`, commit prefix `PROCESS:`.

---

## Ground Rules (all agents)
1. Specs and ADRs are the source of truth. No implementation without an **Approved** spec and an API contract.
2. Every spec starts with `Status: Draft` or `Status: Approved`; ADRs start with `Status: Proposed | Accepted | Superseded`.
   Only the owner approves. The status line is changed by the owner, or by the pm (spec) / cto (ADR) when the ceo's
   brief quotes the owner's explicit instruction verbatim. The agent then adds, directly under the status line:
   `Approved-by: owner, <YYYY-MM-DD>, relayed by ceo: "<verbatim quote>"` (spec) or `Accepted-by: ...` (ADR).
3. Every material decision (product, architecture, ADR change) stops the flow and goes to the owner.
4. All agent files, specs, ADRs and reports are written in English.
5. **Only the `ceo` moves cards between lists.** Every other agent communicates through card comments (REPORT format); the ceo moves the card according to the comment.
6. Nobody archives or deletes cards without the owner's approval (enforced by `.claude/hooks/trello-guard.mjs`).
7. Order: Approved spec → Accepted ADRs → contract → cards. No contract change and no cards while any ADR the spec relies on is `Proposed`.
8. REPORT comments are checked before posting by `.claude/hooks/report-guard.mjs`: dev `DONE`, qa `PASS` and cto `APPROVED` are rejected without the required output blocks and `Dev REPORT check` line.

## Card Template
Every card description follows this template:

```
**Spec/ADR links:** docs/specs/NNNN-x.md, docs/decisions/NNNN-y.md
**Scope:** what this card delivers
**Acceptance Criteria:** see checklist "Acceptance Criteria" (filled by pm from the spec)
**Out of Scope:** what this card does not do
**Depends on:** <CARD-ID>, ... | none
**Agent:** backend-dev | web-dev | android-dev
**Branch:** card/<CARD-ID>-<slug>
**PR:** — (filled when a PR exists)
**Reviewer:** cto
```

## Flows (skills in `.claude/skills/`)
| Command | What happens | Stops for owner |
|---------|--------------|-----------------|
| `/idea <description>` | pm writes Draft spec → ceo shows open questions → (approval) → cto proposes ADRs → (approval) → cto writes contract and Backlog cards → ceo shows board | after Draft, after ADRs, at the end |
| `/adopt` | pm + cto read existing specs, ADRs, board → `docs/reports/adoption-report.md`. No existing document is changed | at the end |
| `/run-card <ID>` | pm (criteria) → dev → qa → cto review → pm (spec check) → Done | at any decision, at the end |
| `/standup` | ceo reports Done / In Progress / Blocked / awaiting owner decision | at the end |

## Card Lifecycle
`Backlog` → (pm fills AC checklist, comments `READY`) → `Ready` → (ceo dispatches dev) → `In Progress` → (dev REPORT `DONE`) → `Code Review & Test` → (qa `PASS` + cto `APPROVED` + pm `SPEC OK`) → `Done`.
Any `BLOCKED` comment → ceo moves the card to `Blocked` and asks the owner. qa `FAIL` or cto `CHANGES REQUESTED` → back to `In Progress`.
