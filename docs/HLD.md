# Thalamix MVP — High-Level Design

## 1. Purpose

Describe the major runtime components, boundaries, data flows and deployment model for Thalamix v0.1.

## 2. Architectural principles

1. Local-first and account-free core.
2. Memory independent of conversations and model providers.
3. Modular monolith before distributed services.
4. Interfaces and adapters isolate external technologies.
5. SQLite is canonical storage; derived indexes are rebuildable.
6. Async extraction must not block client requests.
7. Provenance, reversibility and user control are first-class.
8. Retrieved memories are untrusted data.

## 3. System context

External clients include MCP-compatible AI applications, developer applications using REST/SDK, and the Thalamix dashboard. They communicate with a local Thalamix process. The process owns memory operations and local persistence.

The dashboard is a client of the local API; it must not directly manipulate database tables.

## 4. Component architecture

### 4.1 Interface layer
- **MCP server:** exposes memory tools to compatible AI clients.
- **REST API:** exposes versioned HTTP endpoints.
- **CLI:** initialization, service lifecycle, client registration, status, backup and restore.
- **SDK:** typed client for application developers.
- **Dashboard:** local UI for memory management and configuration.

### 4.2 Application/core layer
- **Memory service:** validation and CRUD use cases.
- **Extraction service:** converts submitted turns into candidate facts.
- **Secret filter:** detects and blocks credentials and configured sensitive patterns.
- **Reconciler:** decides ADD, UPDATE, IGNORE or REVIEW.
- **Retriever:** combines keyword and optional semantic results.
- **Context builder:** applies scope, relevance threshold, deduplication and token budget.
- **Job service:** durable extraction lifecycle and retries.
- **Audit service:** records mutations and security-relevant events.

### 4.3 Infrastructure layer
- SQLite database and migrations.
- FTS5 keyword index.
- Optional vector-index adapter.
- Optional local model provider such as Ollama.
- Local filesystem for configuration and backups.
- OS keychain integration for local secrets where supported.

## 5. Deployment model

Default:
- One local Node.js process.
- HTTP server bound to `127.0.0.1`.
- SQLite database in an application data directory.
- Dashboard served locally or run as a separate local frontend.
- MCP transport configured per supported host.
- No remote listener or cloud dependency by default.

Do not assume one transport configuration works across all MCP hosts. Maintain tested setup guides per host/version.

## 6. Main data flows

### 6.1 Explicit memory write
1. Client calls save-memory or submits content for extraction.
2. Interface validates request and client identity.
3. Authorization checks required scope.
4. Secret filter runs before persistence.
5. Manual memory is stored directly, or extraction job is durably enqueued.
6. Worker extracts candidate facts.
7. Reconciler compares candidates with scoped existing memories.
8. Accepted changes are committed transactionally with version/event records.
9. Embedding/index update runs as a derived operation.
10. Job status is updated and surfaced to clients/dashboard.

### 6.2 Retrieval
1. Client submits query and scope constraints.
2. Interface authenticates and authorizes.
3. Retriever runs FTS5 and optional vector search.
4. Results are merged, deduplicated and ranked.
5. Scope and access filters are applied.
6. Context builder enforces result and token budgets.
7. Response includes memory IDs, type, source and confidence metadata.

### 6.3 Deletion
1. Authorized client requests deletion.
2. Memory becomes unavailable to retrieval immediately.
3. Deletion event is recorded.
4. Derived indexes are updated.
5. Permanent purge follows documented retention policy.

## 7. Retrieval strategy

MVP baseline:
- FTS5 keyword search is always available.
- Vector search is optional and isolated behind `VectorIndex`.
- Merge results using a documented hybrid-ranking strategy.
- Apply scope filters before returning results.
- Deduplicate by canonical memory ID.
- Return a small configurable number of snippets by default.
- Include provenance and confidence.
- Never treat similarity score as truth or overwrite authorization.

Do not hard-code an unvalidated universal scoring formula. Establish a benchmark dataset and tune weights against expected queries.

## 8. Storage and consistency

- SQLite canonical tables store memories, versions, clients, jobs and events.
- FTS5 and vector tables are derived indexes.
- Memory mutation and event/version creation should be transactional.
- Job enqueue must be durable.
- Index updates must be idempotent and repairable.
- Provide an index rebuild command.
- Use database migrations and schema versioning.

## 9. Security boundaries

- Each interface authenticates and authorizes through shared application services.
- Client credentials are random and stored hashed.
- Scopes are enforced centrally.
- Dashboard access is local and protected against cross-origin abuse.
- Loopback binding is the default.
- External model providers are opt-in.
- Logs must redact submitted content, tokens and secrets.
- Prompt-injection-like content in memories remains untrusted data.
- Remote access is out of scope for the default deployment.

## 10. Failure handling

| Failure | Expected behavior |
|---|---|
| Extraction provider unavailable | Keep durable job pending/failed; allow retry |
| Embedding provider unavailable | Store canonical memory; keyword search remains available |
| Vector index corrupted | Rebuild from canonical records |
| MCP client disconnects | No partial memory mutation; client may retry safely |
| Duplicate request | Use idempotency key where applicable |
| Database unavailable | Fail clearly; do not claim successful persistence |
| Worker crash | Resume pending jobs on restart |
| Restore failure | Preserve original database; restore into a temporary location and validate before swap |

## 11. Scalability path

Do not introduce distributed infrastructure in MVP. Future growth can add:
- PostgreSQL storage adapter.
- Remote sync service.
- Background worker process.
- Multi-user tenant and workspace model.
- Model router and orchestration services.

These are future extensions, not MVP assumptions.
