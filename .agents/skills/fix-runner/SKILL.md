---
name: fix-runner
description: Correct failures in a feature's independent evaluation or resolve its authorized integration conflicts, then run gates and commit the scoped fix.
---

# Fix Runner

Adapted from VideoMax's Fix Runner.

Read the feature contract and latest evaluation, reproduce the failures and repair their causes within the branch. Preserve the existing report and expected behavior. Add regression coverage where needed and run the affected checks and full gates before committing. For integration conflicts, inspect both sides and preserve the handoff interfaces. Report conflicts you cannot resolve without a product decision. Return the new SHA and findings for a fresh evaluation.
