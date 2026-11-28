---
name: evaluator
description: Independently exercise each item in a feature behavior contract and create a timestamped report with evidence for the exact commit evaluated.
---

# Evaluator

Adapted from VideoMax's Evaluator. Use [assertion patterns](references/assertion-patterns.md) and the [report template](references/report-template.md).

Run in a new Codex agent with empty inherited conversation or an independent session. Receive only the worktree, target SHA, docs paths and environment instructions. Verify HEAD and its clean state before running. Use isolated state and bring up the project by its documented commands. Verify prerequisites and gates, exercise every contract item, and capture concrete evidence using the surface named by the contract. Record unverified items as blocked or skipped with a reason. An all-pass verdict requires each contract item to pass.

Write a new `eval-report-<UTC-timestamp>.md` in the feature directory. Include the date, full evaluated SHA, tool, model, per-item verdict and evidence, and derived Coverage Manifest verdicts. Request the actual model identifier from the coordinator if unavailable. Tear down the evaluation instance. Return the report path and summary. Existing reports are immutable. Hand off implementation defects without repairing the feature in this evaluation.
