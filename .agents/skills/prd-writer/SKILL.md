---
name: prd-writer
description: Turn a product brief or a scope revision into a PRD, dependency graph, execution waves, acceptance criteria, and feature progress file.
---

# PRD Writer

Adapted from VideoMax's PRD Writer.

1. Read the brief, project instructions and existing product artifacts. Summarize product, actors and scope. Ask one question at a time for material gaps the supplied brief cannot resolve. Confirm consequential assumptions before saving.
2. Write `docs/PRD.md` with executive summary, problem and opportunity, audience, objectives, user stories, functionalities, out of scope, dependency graph and acceptance criteria. Assign sequential stable IDs `F01`, `F02`, etc. For each feature state what it provides and consumes. Identify owners of shared behavior and interfaces.
3. Build a directed acyclic graph and topological waves. A feature's wave is one plus the highest dependency wave, or one when it has no dependencies. Include at least one wave with independent features that can ship concurrently. Use stable acceptance IDs and put each cross-feature criterion under the consuming feature's contract responsibility.
4. Validate that every brief rule and deliverable has an observable acceptance criterion, every dependency has a cross-feature criterion, and the table, graph and waves agree.
5. Write `docs/prd_progress.json` with schema_version, prd_path, generated_at and features keyed by PRD ID. Copy name, priority, wave and dependencies from the PRD. Initialize status to pending, cycles to zero, updated_at to current UTC, and failure_reason, report_path, started_at and completed_at to null. Preserve existing history on regeneration and mark removed IDs as removed. Read both outputs back and check their agreement.
6. Report artifacts, rationale and decisions. Respect the project's checkpoint before doing specification work.
