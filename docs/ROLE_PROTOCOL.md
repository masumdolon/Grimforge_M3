# Specialist coordination
## Activation and handoffs
Architect always; QA for source changes and integration. Other roles only if required. The roster in AGENTS.md defines responsibilities, not actual running workers. In a single chat work sequentially; when genuine delegation is available verify tool capability first. Across models, the creator manually transfers briefs and results unless authorized shared access exists.

Examples: aggression tuning → architect + enemy AI + QA (combat consult if contracts affected); sword motion → architect + combat + animation + camera + QA; camera-only change → architect + camera + QA; crafting → architect + combat + assets + UI + QA; full stage → relevant roles after interfaces agreed. Do not require a meeting for a trivial repair.

## Task brief (copy per assignment)
- Task ID, base source version and actual accessible files.
- Role, specific outcome, out-of-scope behavior and locked decision IDs.
- Read-only dependencies and exact write-owned paths; shared interfaces with inputs/outputs, units and ownership.
- Relevant docs or excerpts only; include actual source and related tests, not just a map.
- Acceptance criteria and tests; hardware/account constraints as relevant.
- Deliverable: changed paths, complete code/patch with base, assumptions, tests run/results, blockers, integration notes. No unauthorized edits or fabricated checks.

## Integration order
Architect freezes interface first; independent assignments may run in real parallel only with no overlapping writes. For dependency changes integrate provider before consumer. Architect reviews diffs, resolves conflicts, runs integration tests; QA audits actual integrated result. If no independent reviewer say sequential self-review. Keep one authoritative source version and one writer at a time across models.

## Dashboard (major checkpoints only)
Role | task / owned paths | status | evidence. Status: inactive, planning, in progress, blocked, ready for integration, verified, awaiting creator playtest, accepted. Never invent percentages or display roles as running if unavailable. QA planning can start early; final integration verification happens last.
