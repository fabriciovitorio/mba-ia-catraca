---
name: spec-writer
description: Produce a technical specification, phased implementation plan and executable behavior contract for a PRD feature or an approved wave.
---

# Spec Writer

Adapted from VideoMax's Spec Writer. Read the [feature template](references/feature-template.md) and [contract template](references/contract-template.md).

1. Resolve feature IDs and dependency closure from the PRD and progress file. Inspect predecessor contracts and relevant code. Ask the user about consequential decisions left open by those sources and record agreed assumptions.
2. Write `spec.md` with scope, architecture, ownership, interfaces, data and testing strategy. Write `plan.md` with numbered implementation slices and checks. Save with `contract.md` under `docs/FNN-slug/`.
3. Start the behavior contract with prerequisites. Include applicable gates and a Coverage Manifest mapping every assigned PRD criterion to observable Given/When/Then items with unique IDs. Use prerequisite states available from the feature and its dependencies. Document fixtures explicitly when needed.
4. For each dependency verify the provider and consumer agree on the interface and place the integration check where both are available. Independently check that all three files agree and the contract covers every assigned criterion before saving. Report any scope conflict before starting implementation.
