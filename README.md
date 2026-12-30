# ORCA — Open Recall & Context Architecture

One memory. Every model. Local-first, open source.

This repo contains the first ORCA slice: SQLite core (FTS5 search, version history, soft delete, secret filter) plus a stdio MCP server. An opt-in synchronous Ollama extraction provider is also available; durable extraction jobs, dashboard, REST and vector search remain future work (see `docs/IMPLEMENTATION_PLAN.md`).

## Run it

```bash
pnpm install
pnpm build
pnpm test
```

Data lives in `~/.orca/orca.db` (override with `ORCA_DB`). The core and MCP server are local-first. The optional Ollama provider uses a loopback endpoint by default.

## Connect a client

Build ORCA, then configure each MCP-compatible client to launch
`packages/mcp/dist/server.js`. Client configuration formats differ; see
[`testers/README.md`](testers/README.md) for Cursor and Claude Code examples.
Use a different `ORCA_CLIENT_ID` per client. By default, clients on the same
machine share `~/.orca/orca.db`; set the same `ORCA_DB` explicitly if needed.
Add "Use search_memory before answering and save_memory when you learn
something durable" to the client's custom instructions.

## Tools

`search_memory`, `save_memory`, `list_memories`, `update_memory`, `delete_memory`, `extract_memories`

`extract_memories` is opt-in. Configure `ORCA_EXTRACTION_PROVIDER=ollama` and
`ORCA_OLLAMA_MODEL=<your-installed-model>` in the MCP server environment to
extract durable facts from text explicitly submitted by the client. See
[`docs/OLLAMA_EXTRACTION.md`](docs/OLLAMA_EXTRACTION.md).

## Known limits (slice 1)

- Keyword search only (stemmed FTS5). Paraphrased queries with no shared word will miss. Vector search is the next slice.
- Memories are saved when the client calls `save_memory`; there is no passive capture.
- stdio only: Claude web / ChatGPT web need the remote mode planned in `docs/SECURITY.md`.
- Database is not yet encrypted (ADR-012 is still Proposed).
- Per-client scopes/tokens are not enforced yet (stdio is a single local trust boundary).

## Docs

PRD, HLD, LLD, security and ADRs are in [`docs/`](docs/). Original bundle README: `README.docs.md`.
