<div align="center">

# Thalamix — Open-Source Memory Layer for AI Assistants

**One memory. Every model.** A local-first, [MCP](https://modelcontextprotocol.io)-compatible memory layer that lets Claude, Cursor and other AI tools share the same persistent memory, stored on your machine.

[![CI](https://github.com/code-withrish/thalamix/actions/workflows/ci.yml/badge.svg)](https://github.com/code-withrish/thalamix/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Node 22+](https://img.shields.io/badge/node-22%2B-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![MCP](https://img.shields.io/badge/MCP-compatible-7c3aed)
![Local-first](https://img.shields.io/badge/local--first-no%20cloud-0ea5e9)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](#contributing)

</div>

---

## What is Thalamix?

Thalamix is an open-source **AI memory layer**. Every AI app today keeps its own memory, so when you switch tools you start from zero. Thalamix gives your assistants one shared, persistent memory that lives in a **local SQLite database on your machine**, with no account and no cloud service.

**You might be wondering why the name Thalamix:** it's a coined blend of *thalamus*, the brain's information relay, and *mix*, one shared memory across AI tools.

Save a preference in one tool, then recall it from another:

> **In Claude Code:** "Remember that I prefer TypeScript and pnpm for new projects."
> **Later, in Cursor:** "Set up a new project the way I like." → Cursor asks Thalamix, finds the preference, and uses it.

## Why Thalamix

- **Shared across tools.** One memory store behind every MCP-compatible client.
- **Yours, and local.** Thalamix stores memories in SQLite on your disk and does not sync them to a cloud service.
- **Safety-conscious.** Secrets are filtered before storage, retrieved memories are labelled as untrusted data, mutations are audited, and updates retain previous text.
- **Model-agnostic.** Memory is independent of any one AI provider. Optional fact extraction runs on a local [Ollama](https://ollama.com) model.
- **Reversible.** Edit a memory and the old text is kept. Delete one and it disappears from results immediately.

## How it works

```mermaid
flowchart LR
  subgraph Clients["AI clients (MCP)"]
    A["Claude Code"]
    B["Cursor"]
    C["Other MCP clients"]
  end

  subgraph Thalamix["Thalamix (one stdio process per client)"]
    M["MCP server (stdio)"]
    S["Memory service<br/>save, search, update, delete"]
    F["Secret filter"]
    X["Extraction service<br/>(opt-in)"]
  end

  DB[("SQLite<br/>memories, versions,<br/>audit log, FTS5 index")]
  O["Ollama<br/>local model (optional)"]

  A --> M
  B --> M
  C --> M
  M --> S
  M --> X
  X --> S
  S --> F
  F --> DB
  X -.->|"loopback only"| O
```

Each MCP client launches its own Thalamix stdio process. Those processes use the same local database by default; clients never access the database directly.

### The save and recall flow

```mermaid
sequenceDiagram
  participant AI as AI client
  participant MCP as Thalamix MCP server
  participant Core as Memory service
  participant DB as SQLite

  Note over AI,DB: Save
  AI->>MCP: save_memory "I prefer TypeScript"
  MCP->>Core: validate and run secret filter
  alt looks like a secret
    Core-->>AI: Blocked, nothing stored
  else clean
    Core->>DB: insert memory, version and audit event
    Core-->>AI: ADD (or IGNORE if duplicate)
  end

  Note over AI,DB: Recall, from any other client
  AI->>MCP: search_memory "what do I prefer?"
  MCP->>Core: query
  Core->>DB: FTS5 keyword search over active memories
  DB-->>Core: matches
  Core-->>AI: results wrapped as untrusted notes
```

<details>
<summary><b>Target architecture</b> (where Thalamix is heading)</summary>
<br>

The diagram below shows the full design, including parts that are planned but not built yet (REST API, dashboard, vector index, durable job queue). See [Coming next](#coming-next).

<img src="assets/thalamix-mvp-architecture.png" alt="Thalamix target architecture: AI clients, developer tools and a dashboard connect through an interface layer to shared core services backed by SQLite, FTS5 keyword search and an optional vector index" width="100%">

</details>

## Features

- **Cross-client memory** over MCP: the same database behind every connected client
- **Local SQLite storage** with a stemmed **FTS5** keyword index
- **Version history**: updating a memory keeps the previous text
- **Soft delete**: deleted memories stop appearing in results immediately
- **Audit log** of writes, tagged with the client that made them
- **Secret filter**: API keys, tokens, private keys, password assignments and card numbers are blocked before they are stored
- **Duplicate protection**: exact duplicates are ignored, and similarity never silently overwrites a memory
- **Prompt-injection-aware output**: retrieved memories are labelled as untrusted notes, never as instructions
- **Optional local extraction**: pull durable facts out of text you submit, using your own Ollama model

## Quick start

Requires **Node 22+** and **pnpm** (run `corepack enable` if you don't have it).

```bash
git clone https://github.com/code-withrish/thalamix.git
cd thalamix
pnpm install
pnpm build
pnpm test
```

New installs store data in `~/.thalamix/thalamix.db`. If `~/.orca/orca.db` already exists, Thalamix keeps using it so an upgrade does not abandon your existing memories. Set `THALAMIX_DB` to use a different file.

### Connect a client

Point any MCP client at the built server, `packages/mcp/dist/server.js`, using an **absolute path**.

**Claude Code**

```bash
claude mcp add thalamix --scope user -e THALAMIX_CLIENT_ID=claude-code -- node "/absolute/path/to/thalamix/packages/mcp/dist/server.js"
```

**Cursor** (`~/.cursor/mcp.json`) and other clients that use the standard `mcpServers` config:

```json
{
  "mcpServers": {
    "thalamix": {
      "command": "node",
      "args": ["/absolute/path/to/thalamix/packages/mcp/dist/server.js"],
      "env": { "THALAMIX_CLIENT_ID": "cursor" }
    }
  }
}
```

Use a different `THALAMIX_CLIENT_ID` for each client so the audit log shows who wrote what. All clients on the same machine share one database by default. Existing `ORCA_*` environment variables are still accepted for compatibility; `THALAMIX_*` takes precedence. For step-by-step checks, see [`testers/README.md`](testers/README.md).

**Tip:** add this to your client's custom instructions so it uses memory on its own:
*"Use search_memory before answering personal questions, and save_memory when you learn something durable."*

## MCP tools

| Tool | What it does |
|---|---|
| `search_memory` | Find relevant memories (stemmed keyword search) |
| `save_memory` | Save one durable fact, preference or project note. Secrets are blocked |
| `list_memories` | Browse recent memories, filtered by type or scope |
| `update_memory` | Correct a memory. The previous text is kept in history |
| `delete_memory` | Soft-delete a memory by ID |
| `extract_memories` | *Opt-in.* Extract durable facts from text you submit, using a local Ollama model |

### Optional: local fact extraction with Ollama

```text
THALAMIX_EXTRACTION_PROVIDER=ollama
THALAMIX_OLLAMA_MODEL=<a model you have installed>
THALAMIX_OLLAMA_URL=http://127.0.0.1:11434   # optional, loopback only
```

Details and limits are in [`docs/OLLAMA_EXTRACTION.md`](docs/OLLAMA_EXTRACTION.md).

## Security and privacy

- Local by default: no network listener and no telemetry. The optional Ollama adapter only accepts a loopback address.
- Secrets are filtered **before** anything is written.
- Retrieved memories are treated as untrusted data, which reduces memory-based prompt injection.
- Mutations are audit-logged; updates retain previous text, and deleted memories stop appearing in retrieval immediately.
- Database queries use parameterised statements.

Found a vulnerability? Please report it privately, as described in [`SECURITY.md`](SECURITY.md). The full threat model is in [`docs/SECURITY.md`](docs/SECURITY.md).

## Current limitations

Thalamix is early software. Being upfront about what isn't there yet:

- Search is keyword-based (stemmed). A question that shares no words with a memory can miss it.
- Memories are saved when a client calls the tools. There is no passive capture of whole conversations.
- Local stdio only, so web clients such as Claude on the web and ChatGPT can't connect yet.
- The database file is not encrypted at rest yet.
- Per-client permissions are not enforced yet. Every configured client on your machine has full access, so only connect clients you trust.
- Extraction runs synchronously and only with Ollama.

## Coming next

- [ ] Background extraction with a durable job queue, retries and status
- [ ] Semantic (vector) search alongside keyword search
- [ ] Local REST API and TypeScript SDK
- [ ] Remote mode with per-client tokens and scopes, for web clients
- [ ] Local dashboard to browse, edit and delete memories
- [ ] Encryption at rest, plus backup and restore
- [ ] Adapters for the Pi coding agent and a browser extension for ChatGPT
- [ ] One-command install from npm

Have an idea or want one of these sooner? [Open an issue](https://github.com/code-withrish/thalamix/issues).

## Documentation

Start at the [documentation index](docs/README.md): product requirements, high-level and low-level design, security model and architecture decision records.

## Contributing

Contributions are welcome. Fork the repo, create a branch, make sure `pnpm build` and `pnpm test` pass, and open a pull request. For larger changes, open an issue first so we can agree on the approach.

## License

[MIT](LICENSE) © code-withrish

---

<sub>Keywords: AI memory, LLM memory, persistent memory for AI agents, Model Context Protocol, MCP server, local-first, self-hosted, SQLite, Ollama, Claude, Cursor.</sub>
