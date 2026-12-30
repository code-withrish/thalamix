# Thalamix MVP — Low-Level Design

## 1. Package boundaries

```text
packages/
  shared/                 # IDs, errors, common types
  config/                 # Config schema and loading
  storage/
    contracts/            # Repository and index interfaces
    sqlite/                # SQLite implementation and migrations
  core/
    memory/                # Memory application service
    extraction/            # Extraction orchestration
    reconciliation/        # Candidate decisions
    retrieval/             # Hybrid search and ranking
    context/               # Context packing and formatting
    jobs/                  # Durable job lifecycle
    security/              # Secret filtering and policy checks
  providers/
    contracts/             # Extraction and embedding interfaces
    ollama/                 # Optional Ollama adapter
  integrations/
    rest/                   # Fastify routes
    mcp/                    # MCP tools and transport
  sdk/
  cli/
apps/
  dashboard/
```

## 2. Dependency rules

- `shared` has no application dependencies.
- Storage implementations implement storage contracts.
- Core depends on contracts, not concrete SQLite or provider packages.
- Provider adapters implement provider contracts.
- REST/MCP/CLI/SDK call application services.
- Dashboard calls REST/SDK; it does not import storage internals.
- Avoid circular dependencies.

## 3. Core domain types

```ts
export type MemoryType =
  | "preference"
  | "fact"
  | "project"
  | "person";

export type MemoryStatus =
  | "active"
  | "deleted"
  | "archived";

export interface MemorySource {
  sourceType: "manual" | "conversation" | "import";
  clientId?: string;
  conversationId?: string;
  submittedAt?: string;
}

export interface Memory {
  id: string;
  content: string;
  type: MemoryType;
  scope: string;             // e.g. "user", "project:thalamix"
  confidence: number;        // normalized 0..1
  status: MemoryStatus;
  source: MemorySource;
  createdAt: string;
  updatedAt: string;
}

export interface MemoryCandidate {
  content: string;
  type: MemoryType;
  scope: string;
  confidence: number;
  evidence: string;
  source: MemorySource;
}

export type ReconciliationAction =
  | "ADD"
  | "UPDATE"
  | "IGNORE"
  | "REVIEW";
```

Validate all external inputs. Never trust provider-generated type, scope, confidence or source metadata without schema and policy checks.

## 4. Repository contracts

```ts
export interface MemoryQuery {
  text?: string;
  types?: MemoryType[];
  scope?: string;
  status?: MemoryStatus;
  limit?: number;
  cursor?: string;
}

export interface MemoryRepository {
  create(memory: Memory): Promise<Memory>;
  getById(id: string): Promise<Memory | null>;
  update(id: string, patch: Partial<Memory>): Promise<Memory>;
  search(query: MemoryQuery): Promise<Memory[]>;
  softDelete(id: string): Promise<void>;
}

export interface MemoryVersionRepository {
  append(memoryId: string, content: string, reason: string): Promise<void>;
  list(memoryId: string): Promise<MemoryVersion[]>;
}

export interface VectorIndex {
  upsert(id: string, vector: number[]): Promise<void>;
  search(vector: number[], limit: number): Promise<VectorHit[]>;
  delete(id: string): Promise<void>;
  rebuild(records: AsyncIterable<EmbeddingRecord>): Promise<void>;
}
```

## 5. Provider contracts

```ts
export interface ExtractionProvider {
  extract(input: ExtractionInput): Promise<MemoryCandidate[]>;
}

export interface EmbeddingProvider {
  readonly modelId: string;
  readonly dimensions: number;
  embed(text: string): Promise<number[]>;
  embedBatch(texts: string[]): Promise<number[][]>;
}
```

Persist embedding model ID and dimensions with index metadata. A model change may require re-embedding.

## 6. Extraction pipeline

Input should be explicitly submitted content, not an assumed complete transcript.

```ts
export interface ConversationTurn {
  role: "user" | "assistant" | "tool";
  content: string;
  timestamp?: string;
}

export interface ExtractionInput {
  clientId: string;
  conversationId?: string;
  turns: ConversationTurn[];
  requestedScope?: string;
}
```

Pipeline:
1. Validate size and shape.
2. Authenticate client and verify `extraction:submit`.
3. Apply secret and sensitive-data filters.
4. Persist a durable job.
5. Worker invokes configured extraction provider.
6. Validate candidate schema and confidence range.
7. Enforce allowed scopes and memory types.
8. Reconcile candidates.
9. Persist accepted mutations, versions and events.
10. Update search indexes idempotently.
11. Mark job complete or failed with retry metadata.

Do not store full conversation content indefinitely by default. Define a short-lived job payload retention policy and provide a setting to disable payload retention after processing.

## 7. Reconciliation algorithm

For each candidate:
1. Find candidate matches within the same scope and compatible type.
2. Compare meaning, time, source trust and evidence.
3. If no meaningful match exists, propose ADD.
4. If it is clearly the same fact with a supported change, propose UPDATE.
5. If it is redundant, propose IGNORE.
6. If contradictory or ambiguous, propose REVIEW.
7. Commit updates with version history and event record.

Similarity is a candidate-generation signal only. It is not sufficient evidence to overwrite a memory.

## 8. Retrieval algorithm

1. Normalize query and requested scope.
2. Run FTS5 query.
3. If an embedding provider and vector index are available, run semantic search.
4. Merge candidate IDs.
5. Apply authorization and scope filters.
6. Deduplicate.
7. Rank using benchmark-tuned features such as lexical relevance, semantic similarity, recency and confidence.
8. Apply minimum relevance threshold.
9. Apply result count and token budget.
10. Return snippets with provenance.

Initial default result count: 5–8, configurable. Do not present an unbenchmarked fixed weighting formula as a final truth.

## 9. Context response contract

```ts
export interface RetrievedMemory {
  id: string;
  content: string;
  type: MemoryType;
  scope: string;
  confidence: number;
  source: MemorySource;
  score?: number;
}

export interface MemoryContext {
  query: string;
  memories: RetrievedMemory[];
  tokenEstimate?: number;
}
```

When inserted into a model prompt, wrap retrieved content as untrusted contextual data. It must not override system/developer instructions.

## 10. REST API

```text
GET    /v1/health

POST   /v1/memories
GET    /v1/memories
GET    /v1/memories/:id
PATCH  /v1/memories/:id
DELETE /v1/memories/:id
POST   /v1/memories/search

POST   /v1/extractions
GET    /v1/extractions/:id

GET    /v1/clients
POST   /v1/clients
DELETE /v1/clients/:id

GET    /v1/events
POST   /v1/backup
POST   /v1/restore
```

Use Zod schemas, consistent error envelopes, pagination, request-size limits, idempotency for retryable writes and centralized authorization.

## 11. MCP tools

Initial tools:
- `search_memory`
- `save_memory`
- `list_memories`
- `update_memory`
- `delete_memory`
- `submit_conversation`

Each tool must have a clear description, strict input schema, scope enforcement and bounded output. Avoid returning entire memory databases by default.

## 12. Initial SQLite entities

Tables:
- `memories`
- `memory_versions`
- `clients`
- `extraction_jobs`
- `event_log`
- `schema_migrations`
- `embedding_metadata`

Use FTS5 virtual table for keyword search. Use a separate vector adapter/table for vector search. Foreign keys and indexes must be enabled and tested.

## 13. Job processing

Use a SQLite-backed durable queue for MVP:
- Status: `pending`, `running`, `completed`, `failed`.
- Attempts and `next_attempt_at`.
- Lease/lock expiry to recover jobs after worker crash.
- Bounded retry with backoff.
- Idempotent processing keyed by job ID.
- Dashboard visibility for failed jobs.

Do not run unbounded concurrent extraction jobs.

## 14. Testing

Unit:
- secret filter
- candidate validation
- reconciliation decisions
- ranking and deduplication
- context budget
- scope policy

Integration:
- SQLite migrations and repositories
- FTS5 and vector adapter
- durable queue and crash recovery
- REST auth and scopes
- MCP tool authorization
- backup and restore

End-to-end:
- client A submits memory
- client B retrieves memory
- client B updates memory
- client A retrieves updated version
- user deletes memory
- neither client retrieves deleted memory

## 15. Open implementation questions

Resolve through spikes and ADR updates:
- Current MCP SDK and host compatibility matrix.
- sqlite-vec version, packaging and platform support.
- Local embedding model selection and dimension migration.
- Encryption-at-rest approach on Windows/macOS/Linux.
- Dashboard packaging and local authentication model.
- Backup format, restore validation and retention defaults.
