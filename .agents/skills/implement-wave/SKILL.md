---
name: implement-wave
description: Coordinate an approved PRD wave across Codex agents in isolated Git worktrees and maintain evidence of parallel implementation and PR integration.
---

# Implement Wave

Codex adaptation of VideoMax's implement-and-evaluate-tmux workflow.

1. Resolve the wave and require integration of predecessor features before starting. Inspect its contracts for overlap, agree on handoffs and assign shared-path ownership. Set up one branch and worktree per feature from the same verified base, with independent Compose project names and host ports.
2. Delegate `$implement-and-evaluate` for separate features through Codex agents, within available slots. For the designated parallel wave, execute at least two simultaneously. Keep first and last implementation commit SHAs and timestamps for each feature. Use independent evaluator agents with empty inherited context.
3. Reconcile progress centrally to avoid concurrent writes to the same entry. Verify contract results and overlapping commit intervals. After specific authorization, push and open PRs with the GitHub CLI. Record PR links and await human review and merge.
4. After integration, exercise cross-feature criteria against main. Report gates, evidence, PRs and pending issues. Pause before starting the next wave.
