# Thalamix MVP — Implementation Plan

## Delivery strategy

Build a modular monolith. Prove durable memory and cross-client retrieval before investing in the full dashboard or future orchestration.

A focused solo implementation may take approximately 6–8 weeks, but the estimate depends on native dependency packaging and MCP host compatibility.

## Milestones

### M0 — Technical spikes
- Verify supported MCP clients and connection workflows.
- Test SQLite + FTS5 on Windows, macOS and Linux.
- Evaluate `sqlite-vec` packaging and rebuild behavior.
- Test optional Ollama extraction and embedding.
- Decide local configuration and credential storage.

Exit: documented compatibility matrix and no unresolved blocker to local storage.

### M1 — Repository foundation
- pnpm workspace and Turborepo.
- TypeScript strict mode.
- Jest, lint and formatting.
- CI for install, build, lint and tests.
- Shared errors, IDs, config and domain contracts.
- SQLite migrations.

Exit: clean install and migration on supported platforms.

### M2 — Memory CRUD
- Repository implementation.
- Memory service.
- Source attribution.
- Scope model.
- Version history and event log.
- Soft delete and purge policy.

Exit: persistence/restart and CRUD tests pass.

### M3 — Memory intelligence
- Durable extraction jobs.
- Provider contract and Ollama adapter.
- Candidate schema validation.
- Secret filtering.
- Reconciliation ADD/UPDATE/IGNORE/REVIEW.
- Job retries and status.

Exit: representative fixture tests pass; no similarity-only overwrite.

### M4 — Retrieval
- FTS5.
- VectorIndex interface.
- Optional vector implementation.
- Hybrid candidate merge and ranking.
- Scope filtering and context budget.
- Benchmark dataset.

Exit: retrieval benchmark and index rebuild tests pass.

### M5 — Integrations
- REST API and centralized auth.
- MCP tools and host-specific setup guides.
- SDK.
- CLI.
- Cross-client integration tests.

Exit: one client submits and another retrieves the same memory.

### M6 — Dashboard
- Overview and local status.
- Memory list, search, detail and edit.
- Provenance and version history.
- Client registration/revocation.
- Extraction job visibility.
- Settings and backup UI.

Exit: non-developer user can manage memories without editing database files.

### M7 — Hardening and release
- Backup/restore.
- Security review and threat model.
- Windows/macOS/Linux smoke tests.
- Documentation and examples.
- License, contribution and vulnerability reporting.
- Versioned release and known limitations.

Exit: all P0 acceptance criteria pass.

## Suggested first engineering tasks

1. Create workspace and package boundaries.
2. Define domain types and repository interfaces.
3. Implement SQLite migrations and memory repository.
4. Implement memory application service.
5. Add unit and integration tests.
6. Add FTS5 search.
7. Add client authentication and scopes.
8. Add extraction job queue.
9. Add provider contracts and local provider.
10. Add reconciliation and provenance.
11. Add MCP and REST.
12. Add dashboard and CLI onboarding.

## Definition of done

- A clean local install works.
- No account or cloud is required.
- Memory survives restart.
- Source attribution is visible.
- Extraction failures are recoverable.
- Scope and client permissions are enforced.
- Deleted memories are not retrievable.
- Backup can be restored and validated.
- Cross-client acceptance test passes.
