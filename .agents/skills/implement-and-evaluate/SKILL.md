---
name: implement-and-evaluate
description: Orchestrate implementation, independent contract evaluation and targeted correction for a single approved feature.
---

# Implement and Evaluate

Adapted from VideoMax's Implement and Evaluate. Use the [journal template](references/journal-template.md) for run history.

1. Confirm the feature, dependency readiness, branch, authorized stage and worktree. Assign the first pass to `$implement-feature`.
2. Spawn a new independent Codex agent with `fork_turns="none"` to run `$evaluator` against the resulting SHA. Supply paths and environment requirements, with implementation discussion excluded. Commit the new report separately.
3. For failures, invoke `$fix-runner` and run a fresh evaluator on the resulting SHA. Stop on an external blocker or when repeated evaluation shows no progress and report the evidence.
4. Keep the progress entry, most recent report path and journal consistent. Use implementing, implemented, done or fail to reflect observed state. The wave coordinator handles integration and requests authorization before push. Wait for human review before merge.
