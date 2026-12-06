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

Further agent file changes were made after this retrospective; see section 7.

## 5. Recommended improvements before using the network on a real project

### P1 - fix before real use
1. **Make approval rules consistent (done, see section 7).** Spec approval and ADR acceptance should follow one rule. Either the cto or pm may set the status when the ceo relays the owner's explicit instruction (quoting it in the file or the comment), or only the ceo or owner does. The current split caused a stall and a manual edit. This is a decision for the owner.
2. **Enforce order: ADRs Accepted, then contract and cards (done, see section 7).** Not yet exercised in practice. Add it as an explicit precondition in the cto agent file ("do not write the contract or create cards while any ADR is Proposed"), and have the ceo check it in `/idea`.
3. **Document the git model (done, see section 7).** Add to CLAUDE.md and the ceo file:
   - branching from an unmerged dependency card
   - one worktree per parallel dev (path, `.git/info/exclude`, and removal from outside the worktree)
   - the merge order
4. **Allow safe verification commands in advance (done, see section 7).** Add a documented allowlist in `.claude/settings.json` or `settings.local.json` (redocly lint, `npm test`, `npm run build`, git read-only commands). The classifier ignored chat approval, so agents will keep stalling without it.

### P2 - fix soon
5. **Add `lint` and `typecheck` to Project Config Commands.** Do it after SBX-008/009 and SBX-011/012, and require them in dev REPORTs. Until then "not configured" is the honest value, and it should stay visible.
6. **Package-lock strategy for parallel cards (done, see section 7).** Pick one rule: the ceo regenerates the lock after each merge and re-runs the tests and the build, or dependency additions are serialized to a single card. Write it in CLAUDE.md.
7. **Check REPORT quality mechanically (done, see section 7).** Consider a hook or ceo checklist step that rejects a dev REPORT without a command output block and exit status. The prose rule already worked once (qa and cto caught the false "Build: ok"), so this is hardening, not a fix.
8. **Align Node engines** (SBX-010) before relying on CI or a second machine.

### P3 - nice to have
9. **Shorter REPORTs.** Limit comment length and forbid leftover context. Put long detail in `docs/reports/`.
10. **Resolve the npm `allowScripts` warning** for esbuild and mongodb-memory-server in a deliberate card, not ad hoc.
11. **Write the language convention down:** replies in the owner's language, artifacts in English.
12. **Cover untested paths.** The delete flow, the 409 behavior, and the notes UI were not run. Run SBX-003 and SBX-005 before judging the network ready.

## 6. Final state

Updated after the validation run (section 7).

- `main` is at `31859a4`. Nothing was pushed. The only branch is `main`.
- Board "Agents Sandbox":
  - Done: SBX-001, SBX-002, SBX-003, SBX-004, SBX-007.
  - Backlog: SBX-005, SBX-006, SBX-008, SBX-009, SBX-010, SBX-011, SBX-012, SBX-013.
- Spec 0001 is Approved. The 7 ADRs are Accepted.
- The contract is unchanged since `d9a4df5`. It passes lint with 0 errors and 3 accepted warnings.

### Final verification on `main` (`31859a4`)

`npm test` (exit 0):
```
 Test Files  2 passed (2)
      Tests  31 passed (31)
   Duration  5.80s (import 52%, tests 44%, transform 4%)
> web@0.1.0 test
> vitest run
 RUN  v5.1.2 C:/Users/odeli/agents-sandbox/web
 Test Files  2 passed (2)
      Tests  18 passed (18)
   Duration  5.73s (environment 78%, setup 12%, import 5%, tests 4%, transform 1%)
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
✓ built in 1.88s
BUILD-EXIT=0
```

`node --test .claude/hooks/report-guard.test.mjs` (exit 0):
```
ℹ tests 16
ℹ pass 16
ℹ fail 0
HOOK-TEST-EXIT=0
```

## 7. Validation run

Purpose: after the retrospective, the owner had P1 items 1-4, P2 #6 and P2 #7 fixed. The owner then ran SBX-007 and SBX-003 to validate the fixes, and stopped the network test.

### Process fixes (all on `main`, no push)

- `500c84e` "PROCESS: Unify approval rule, enforce ADR order, document git model and allowlist":
  - **P1 #1, approval rule.** The pm (spec) and the cto (ADR) may set Approved or Accepted only when the ceo's brief quotes the owner's explicit instruction verbatim. They record `Approved-by:` or `Accepted-by:` under the status line. Changed in CLAUDE.md Ground Rule 2, pm.md, cto.md, ceo.md and `/idea` step 3.
  - **P1 #2, order.** Ground Rule 7: Approved spec, then Accepted ADRs, then contract, then cards. The cto must not write the contract or create cards while any related ADR is Proposed. The ceo verifies the status lines first. Also in `/idea` step 6.
  - **P1 #3, git model.** Documented in CLAUDE.md (Git) and ceo.md:
    - branch base is `main`, or the dependency's last commit if it is not merged
    - one worktree per extra parallel dev under `.claude/worktrees/` (now in `.gitignore`), removed from the repo root
    - merge ff-only, else `--no-ff`
    - test and build on `main` after every merge
    - `process-<slug>` branches with the `PROCESS:` prefix
    - dev files: work only in the directory named in the brief
  - **P1 #4, allowlist.** In `.claude/settings.json`: redocly lint, `git worktree list`, `git rev-parse`, `git merge-base`, `git ls-files`, in addition to the existing npm test/build and git read rules. New Commands row "Lint contract".
  - **P2 #6, package-lock rule.** Only a card that adds or removes a dependency changes it. On conflict: `git checkout --ours package-lock.json`, `npm install`, test and build, and commit only if both pass.
- `312869d` "PROCESS: Add report-guard hook ..." (P2 #7). See report-guard below.
- `8992642` "PROCESS: Add Process check line to ceo end-of-card summary":
  - The ceo REPORT format now has a `Process check:` line per card. It covers ADR order, git model, pre-approved commands and report-guard: no violation, or the violation and who caught it.
  - The Definition of Done requires it in every end-of-card summary.
- Also: the retrospective was committed (`3054aff`, `082ae7f`). Follow-up card SBX-013 (single shared Clock type, backend, Backlog) was created from an SBX-007 review note.
- The ceo has no file-edit tool. A general-purpose agent wrote the approved text verbatim, and the ceo reviewed each diff before committing.

### SBX-007 (move notes routes into a Fastify plugin), merged as `6edbe09`

- **Round 1.**
  - backend-dev DONE pasted only summaries and counts of test and build output.
  - The cto posted CHANGES REQUESTED (missing command output).
  - **qa posted PASS anyway.** It did not apply its own missing-output rule, and its own REPORT also lacked the required output.
  - The ceo flagged it on the card and sent qa back for round 2.
- **Round 2.** The dev reposted full output (22/22 tests, build exit 0). qa PASS, cto APPROVED (one non-blocking note, which became SBX-013), pm SPEC OK 9/9.
- **P1 check.**
  - The git model worked without intervention: branch from main `500c84e`, base commit and working directory named on the card and in the brief, ff-only merge, test and build on main exit 0. No worktree was needed with one dev.
  - Pre-approved commands: no blocks or permission prompts. Redocly was not needed, so its rule is still untested in practice.
  - ADR order: not exercised.
- **Conclusion.** A prose rule alone did not stop qa from passing a report without output. This led to report-guard.

### report-guard (P2 #7), `312869d`

- File: `.claude/hooks/report-guard.mjs`. It is a PreToolUse hook on `trelloWriteCard` add_comment and update_comment.
- It checks dev `DONE`, qa `PASS` and cto `APPROVED` comments:
  - Tests and Build need `(exit 0)` and a fenced block of real output. Minimum is 5 non-empty lines for tests (with a pass/fail count line) and 3 for build. 15 was not used because the full vitest output is shorter.
  - Lint needs the same, or `Lint: not configured: <command>`.
  - qa PASS and cto APPROVED need `Dev REPORT check: ok (<dev DONE comment id>)`.
  - Anything else is denied with a list of what is missing.
- Tests: `.claude/hooks/report-guard.test.mjs`, 16 tests. The real SBX-007 round-1 comments are used as rejected cases. The command was added to CLAUDE.md Commands ("Test hooks"), and Ground Rule 8 was added.
- Agent files updated:
  - fenced output blocks in the dev and qa REPORT formats
  - a `Dev REPORT check` line for qa and cto
  - the ceo moves a card only on a REPORT comment that is on the card
- Live tests: a malformed DONE from the main session and a malformed PASS from a qa subagent were both blocked. Nothing was posted to the card.
- A template mismatch was found during implementation and fixed before commit. The Lint "not configured" line sat inside the fence, which the hook would reject.
- Limit: the hook checks form, not truth. qa re-running commands and the ceo checking git remain the truth checks.

### SBX-003 (DELETE /api/v1/notes/{id}, old notes only), merged as `31859a4`

- One round, no returns.
- Atomic conditional delete:
  - 204 for a note at least 7 days old (removed)
  - 409 for a younger note (kept)
  - 404 for a missing or malformed id (never 500)
  - no response bodies
- 9 new tests. Backend: 31/31.
- dev DONE, qa PASS and cto APPROVED all passed report-guard on the first post. pm SPEC OK 7/7.
- Non-blocking cto note: the malformed-id test does not assert an empty body. The owner decided not to create a card.
- Process check: no violation of the git model, pre-approved commands or report-guard. No ceo intervention was needed.

### Still not validated

- **ADR order (P1 #2) has not been exercised in practice.** Neither validation card had new ADRs or contract changes. It needs a new `/idea` run.
- The `Approved-by:` / `Accepted-by:` flow (P1 #1) was also not exercised.
- Worktrees for parallel devs and the package-lock conflict rule were not exercised (one dev at a time, no dependency changes).
- The redocly allowlist rule was not exercised.
- Not run: the web notes UI (SBX-005, SBX-006) and SBX-008 to SBX-013.
