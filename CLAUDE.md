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
- Android: not used in this project.

### Repository Layout (npm workspaces)
| Path | Purpose | Owner agent |
|------|---------|-------------|
| `backend/` | API server | backend-dev |
| `web/` | Web client | web-dev |
| `contracts/openapi.yaml` | API contract (REST, base path `/api/v1`) | cto |
| `docs/specs/` | Feature specs (`NNNN-title.md`) | pm |
| `docs/decisions/` | ADRs (`NNNN-title.md`) | cto |
| `docs/reports/` | Reports (adoption, audits) | pm, cto |

### Platforms
| Platform | Directory | Agent | Active |
|----------|-----------|-------|--------|
| backend | `backend/` | backend-dev | yes |
| web | `web/` | web-dev | yes |
| android | — | android-dev | no |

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

---

## Ground Rules (all agents)
1. Specs and ADRs are the source of truth. No implementation without an **Approved** spec and an API contract.
2. Every spec starts with `Status: Draft` or `Status: Approved`. Only the owner approves. ADRs start with `Status: Proposed | Accepted | Superseded`.
3. Every material decision (product, architecture, ADR change) stops the flow and goes to the owner.
4. All agent files, specs, ADRs and reports are written in English.
5. **Only the `ceo` moves cards between lists.** Every other agent communicates through card comments (REPORT format); the ceo moves the card according to the comment.
6. Nobody archives or deletes cards without the owner's approval (enforced by `.claude/hooks/trello-guard.mjs`).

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
