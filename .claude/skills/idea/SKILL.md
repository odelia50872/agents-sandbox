---
name: idea
description: Turn a product idea into a Draft spec, then (after owner approvals) ADRs, an API contract and Backlog cards. Run by the ceo in the main session.
argument-hint: <idea description>
disable-model-invocation: true
---

# /idea

Idea: $ARGUMENTS

Run as the ceo. Read **Project Config** in `CLAUDE.md`. Each step ends with a gate; at a gate, present the summary and **stop the turn**. Continue only after the owner answers.

1. **Spec draft** — delegate to `pm` (idea mode) with the idea text. Expect a Draft spec path and a REPORT.
2. **Gate 1** — show the owner: the spec path, the Goal in one line, every `ASSUMPTION:` and every Open Question (numbered). Ask the owner to answer the questions and approve the spec. Stop.
3. After the owner answers: delegate to `pm` to apply the answers to the spec. The owner sets `Status: Approved` (or explicitly tells you to have pm set it). Do not continue while the spec is `Draft`.
4. **ADRs** — delegate to `cto` to propose ADRs for the material technical decisions the spec requires (`Status: Proposed`).
5. **Gate 2** — show each Proposed ADR: decision, alternatives, recommendation. Stop for approval.
6. After approval (ADRs `Status: Accepted`): delegate to `cto` to update the API contract, then to create the cards in `Backlog` per the Card Template.
7. **Gate 3** — read the board and show the owner the new cards with dependencies, agents and branches. Stop. Do not dispatch any dev.
