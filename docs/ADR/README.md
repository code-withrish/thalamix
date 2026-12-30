# Architecture Decision Records

Status labels: **Accepted** means the MVP direction is selected but may be revisited with evidence. **Proposed** means validation is still required.

## ADR-001 — TypeScript monorepo
**Status:** Accepted  
Use TypeScript across backend, SDK, CLI and dashboard-facing contracts to reduce language boundaries and improve developer onboarding. Use pnpm workspaces and Turborepo.

## ADR-002 — Modular monolith
**Status:** Accepted  
Run core services, REST, MCP and job worker in one local deployment initially. Preserve package boundaries. Avoid microservices until independent scaling is needed.

## ADR-003 — SQLite canonical storage
**Status:** Accepted  
Use SQLite for local-first canonical memory, metadata, jobs and event history. PostgreSQL may be added later through repository contracts.

## ADR-004 — MCP primary AI-client integration
**Status:** Accepted  
Use MCP as a primary integration path for compatible AI clients. Maintain a per-host compatibility matrix; do not assume identical support across clients.

## ADR-005 — REST secondary interface
**Status:** Accepted  
Provide a versioned REST API for dashboard, SDK and non-MCP applications. Both REST and MCP call the same application services.

## ADR-006 — Local-first default
**Status:** Accepted  
No account or cloud dependency for core MVP. Bind local HTTP service to loopback. Remote access is out of scope by default.

## ADR-007 — Asynchronous extraction
**Status:** Accepted  
Persist extraction jobs and process them in the background. Client requests should not wait for model extraction. Failed jobs must be visible and retryable.

## ADR-008 — Pluggable embeddings
**Status:** Accepted  
Embedding provider and vector index are interfaces. Store model identity and dimensions. Re-embedding must be supported.

## ADR-009 — Memory independent of transcripts
**Status:** Accepted  
Store normalized memories with provenance. Do not make full conversation archives the canonical memory store.

## ADR-010 — Orchestration is future scope
**Status:** Accepted  
Do not include model routing, goals engine, multi-agent orchestration or workflow builder in MVP. Keep architecture extensible without implementing speculative abstractions.

## ADR-011 — FTS5 always available; vector search optional
**Status:** Proposed  
Use SQLite FTS5 as a baseline. Evaluate `sqlite-vec` behind an adapter due to extension packaging and maturity considerations. Confirm compatibility before accepting.

## ADR-012 — Local encryption strategy
**Status:** Proposed  
Evaluate SQLCipher or platform-native encryption/key management. Do not promise cross-platform encrypted-at-rest behavior until packaging, key lifecycle and recovery are tested.
