# Sandbox Retrospective

Audience: the project owner, and anyone who later adopts this agent network for a real project. It is written for readers who did not watch the session.

Source: the ceo's session log, the repo (git history, agent files, spec, ADRs, contract) and the Trello board "Agents Sandbox". Items marked "not verified" come from the session log only.

## 1. What was tested

The goal was to run the full Spec-Driven Development flow with the agent network (ceo, pm, cto, backend-dev, web-dev, qa) on a small but real application.

- **Application:** a simple notes app, described by the owner in Hebrew. It has a health screen, a list and an add form, and delete only for "old" notes.
- **Flow `/idea`:** idea, Draft spec, owner questions, Approved spec, ADRs, API contract, Backlog cards.
- **Flow `/run-card`:** acceptance-criteria checklist, development, QA, CTO review, spec check, Done. Run on three cards.
- **Process features exercised:**
  - parallel agents (two devs at once, qa and cto at once)
  - owner gates (approval before dev, before merge, before push)
  - failure handling (QA FAIL, CHANGES REQUESTED)
  - an owner-injected defect to check that QA and review catch uncommitted changes

Stack: Node.js, TypeScript, Fastify, MongoDB (Mongoose), React (Vite), Vitest.

## 2. What worked

- **Spec flow.**
  - The pm wrote Draft spec 0001 with 11 assumptions and 14 open questions.
  - The owner answered in rounds.
  - Unanswered questions were deferred as Out of Scope, which also removed AC-5 and AC-6 (text validation). The server accepts empty notes as a result.
  - Decisions reached by the owner: "old" means created at least 7 days ago, inclusive, with a fixed threshold. The delete button is hidden for notes that are not old. The list is newest first. Deleting a note that is not old returns 409.
- **ADRs.** The cto proposed 7 ADRs and the owner approved them per the recommendations: no error bodies for 409 and 404, health reflects MongoDB connectivity (503 `{"status":"error"}`), type-only validation, no E2E tests.
- **Independent verification.**
  - qa and the cto each caught the SBX-002 build failure independently.
  - Both also caught the owner's uncommitted `text` to `content` rename and flagged that it was not part of the commit.
  - The ceo checked dev claims with git and once ran the build itself.
- **Parallel work.** The pm prepared checklists for two cards at once, two devs worked at once, and qa and cto reviewed at once.
- **Gates were respected.**
  - No dev was dispatched without approval.
  - No merge or push happened without approval.
  - The owner's pause before QA was honored, and the ceo also held back the cto review.
  - The ceo did not revert the owner's uncommitted change without asking.
- **Review findings became cards.** Non-blocking findings were turned into Backlog cards (SBX-007 to SBX-012) instead of being lost or silently fixed.
- **Contract linting.** Redocly lint found real contract problems (4 `security-defined` errors). They were fixed.

## 3. What failed or needed intervention

### Process order and rule consistency
- The cto wrote the contract and created cards SBX-001 to SBX-006 before the ADRs were Accepted. Nothing enforces "ADRs Accepted first".
- The cto refused to set the ADRs to Accepted. Its rule says "Never set Status: Accepted yourself", and it did not treat an instruction relayed by the ceo as the owner's consent. The owner edited the status lines by hand.
- The pm had earlier set the spec to Approved on a relayed owner instruction. The pm and cto rules are inconsistent, and the pm behavior arguably bends its own rule.

### Tooling and permissions
- `npx @redocly/cli lint` was blocked twice by the Claude Code auto-mode permission classifier, even after the owner approved it in chat. It worked only after the rule `Bash(npx @redocly/cli lint:*)` was added to `.claude/settings.local.json`. Chat approval does not grant tool permission.
- Lint found 4 `security-defined` errors and 3 warnings. A root `security: []` fixed the errors. Remaining: 0 errors and 3 accepted warnings (license, and 4XX on getHealth and listNotes).

### Git
- Card branches should start from `main`. SBX-001 was not merged when SBX-002 and SBX-004 started, so the ceo branched both from the SBX-001 commit `d187b5d`. The agent files do not describe this.
- Parallel devs cannot share one checkout. The ceo created a git worktree (`.claude/worktrees/SBX-004`), excluded through `.git/info/exclude`. This is also undocumented.
- Merging SBX-002 and SBX-004 conflicted on `package-lock.json`. The ceo regenerated the lock with `npm install` and ran all tests and the build before committing.
- Removing the worktree failed at first because the ceo's own shell was inside it.

### Card quality
- **SBX-001 (backend health):** one pass, no issues.
- **SBX-004 (web routing and health screen):** the cto requested changes for two test-quality issues (a stub leak and a misleading test name). Fixed in one round.
- **SBX-002 (notes list and create API):**
  - The backend-dev REPORT said "Build: ok", but `npm run build` failed with tsc TS2345. The Mongoose schema `text` was not required, so it was typed `string | null | undefined`.
  - qa (FAIL) and the cto (CHANGES REQUESTED) both caught it. Fixed in one round by typing the schema explicitly.
  - The root cause was an unsupported claim in a REPORT. This led to the agent file changes in section 4.
- **Not run:** SBX-003, SBX-005, SBX-006, SBX-007 to SBX-012. The sandbox therefore did not exercise delete (the 409 rule), the notes UI, or the follow-up cards.

### Other observations
- Agents sometimes wrote reports with leftover context, and Trello comments are long.
- The owner prefers Hebrew replies while artifacts stay in English. This worked, but it is a convention held by the ceo, not a written rule (not verified in the agent files).
- Follow-up findings that came out of review:
  - Node engines: react-router 8.5.3, jsdom 31 and vitest 5 need Node >=22.22, but the root still says >=20 (SBX-010).
  - `npm run build` does not type-check test files (SBX-011, SBX-012).
  - No ESLint in backend or web (SBX-008, SBX-009).
  - Notes routes should move into a plugin; SBX-003 now depends on this (SBX-007).
- The npm `allowScripts` warning (postinstall of esbuild and mongodb-memory-server) was not addressed.

## 4. Changes made to the agent files

One change set, commit `96263a0` ("PROCESS: Require real command output in agent REPORTs"), merged to `main`:

- backend-dev, web-dev and android-dev must paste the real output of test, build and lint in their REPORT. That means the last 15 or more lines plus the exit status. "ok" without output is forbidden.
- qa posts FAIL, and the cto posts CHANGES REQUESTED, if a dev REPORT lacks that output.
- Lint is reported as "not configured" until a lint command exists.

No other agent file was changed. Branching from an unmerged dependency, worktrees for parallel devs, and the ADR/spec approval inconsistency remain undocumented or unresolved.

## 5. Recommended improvements before using the network on a real project

### P1 - fix before real use
1. **Make approval rules consistent.** Spec approval and ADR acceptance should follow one rule. Either the cto or pm may set the status when the ceo relays the owner's explicit instruction (quoting it in the file or the comment), or only the ceo or owner does. The current split caused a stall and a manual edit. This is a decision for the owner.
2. **Enforce order: ADRs Accepted, then contract and cards.** Add it as an explicit precondition in the cto agent file ("do not write the contract or create cards while any ADR is Proposed"), and have the ceo check it in `/idea`.
3. **Document the git model.** Add to CLAUDE.md and the ceo file:
   - branching from an unmerged dependency card
   - one worktree per parallel dev (path, `.git/info/exclude`, and removal from outside the worktree)
   - the merge order
4. **Allow safe verification commands in advance.** Add a documented allowlist in `.claude/settings.json` or `settings.local.json` (redocly lint, `npm test`, `npm run build`, git read-only commands). The classifier ignored chat approval, so agents will keep stalling without it.

### P2 - fix soon
5. **Add `lint` and `typecheck` to Project Config Commands.** Do it after SBX-008/009 and SBX-011/012, and require them in dev REPORTs. Until then "not configured" is the honest value, and it should stay visible.
6. **Package-lock strategy for parallel cards.** Pick one rule: the ceo regenerates the lock after each merge and re-runs the tests and the build, or dependency additions are serialized to a single card. Write it in CLAUDE.md.
7. **Check REPORT quality mechanically.** Consider a hook or ceo checklist step that rejects a dev REPORT without a command output block and exit status. The prose rule already worked once (qa and cto caught the false "Build: ok"), so this is hardening, not a fix.
8. **Align Node engines** (SBX-010) before relying on CI or a second machine.

### P3 - nice to have
9. **Shorter REPORTs.** Limit comment length and forbid leftover context. Put long detail in `docs/reports/`.
10. **Resolve the npm `allowScripts` warning** for esbuild and mongodb-memory-server in a deliberate card, not ad hoc.
11. **Write the language convention down:** replies in the owner's language, artifacts in English.
12. **Cover untested paths.** The delete flow, the 409 behavior, and the notes UI were not run. Run SBX-003 and SBX-005 before judging the network ready.

## 6. Final state

- `main` is at `d9a4df5`. Nothing was pushed.
- Board "Agents Sandbox":
  - Done: SBX-001, SBX-002, SBX-004.
  - Backlog: SBX-003, SBX-005, SBX-006, SBX-007, SBX-008, SBX-009, SBX-010, SBX-011, SBX-012.
- Spec 0001 is Approved. The 7 ADRs are Accepted (status lines edited by the owner).
- The contract passes lint with 0 errors and 3 accepted warnings.

### Final verification on `main` (`d9a4df5`)

`npm test` (exit 0):
```
> backend@0.1.0 test
> vitest run
 RUN  v5.1.2 C:/Users/odeli/agents-sandbox/backend
 Test Files  2 passed (2)
      Tests  22 passed (22)
   Duration  11.03s (import 65%, tests 34%, transform 1%)
> web@0.1.0 test
> vitest run
 RUN  v5.1.2 C:/Users/odeli/agents-sandbox/web
 Test Files  2 passed (2)
      Tests  18 passed (18)
   Duration  10.56s (environment 72%, setup 18%, import 5%, tests 3%, transform 1%)
TEST-EXIT=0
```

`npm run build` (exit 0):
```
> backend@0.1.0 build
> tsc -p tsconfig.json
> web@0.1.0 build
> tsc --noEmit && vite build
vite v7.3.8 building client environment for production...
✓ 108 modules transformed.
dist/index.html                  0.33 kB │ gzip:  0.24 kB
dist/assets/index-CVqRTaJ0.js  261.28 kB │ gzip: 83.14 kB
✓ built in 3.69s
BUILD-EXIT=0
```
