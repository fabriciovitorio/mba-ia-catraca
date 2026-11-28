---
name: implement-feature
description: Implement a single approved feature from its specification, phased plan and behavior contract in its assigned branch and worktree.
---

# Implement Feature

Adapted from VideoMax's Implement Feature.

Read AGENTS.md, the feature's three documents and the handoffs of its dependencies. Confirm the branch, base commit, worktree, environment and dependency readiness. Coordinate explicitly any needed edits to shared paths with the wave coordinator.

Implement the plan in order. Provide the seeds, fixtures and mechanisms needed to exercise the contract. Run focused tests during development, then project gates and preliminary contract checks. Inspect the diff and make scoped Conventional Commits. Return commits, commands, results, remaining limitations and handoff interfaces to the coordinator. Independent verification is performed through `$evaluator`.
