# ORCA — Open Recall & Context Architecture

**Tagline:** One memory. Every model. Every AI application.

ORCA is a local-first, open-source memory infrastructure for developers and individual AI users. It provides portable memory and context across compatible AI applications through MCP, REST and SDK interfaces.

## Product direction

ORCA serves two audiences from day one:

1. **Developers and AI builders** — integrate portable memory into agents and applications using MCP, REST and the SDK.
2. **Individual AI users** — manage their memories through a local dashboard and connect compatible AI clients.

The default deployment is **local-first**: no ORCA account or cloud service is required for core functionality.

## MVP promise

A user can submit information from one compatible AI client, have ORCA extract and store useful memories locally, then retrieve that context from another compatible client. Users can inspect, correct and delete memories.

## Documentation

- [Product Requirements (PRD)](docs/PRD.md)
- [High-Level Design (HLD)](docs/HLD.md)
- [Low-Level Design (LLD)](docs/LLD.md)
- [Implementation Plan](docs/IMPLEMENTATION_PLAN.md)
- [Security and Threat Model](docs/SECURITY.md)
- [Architecture Decision Records](docs/ADR/README.md)
- [Architecture Diagram](assets/orca-mvp-architecture.png)

## MVP scope

Included:
- Local memory CRUD and version history
- Explicit conversation submission and asynchronous extraction
- Memory reconciliation and provenance
- Keyword retrieval using SQLite FTS5
- Pluggable vector index; evaluate `sqlite-vec`
- MCP server, REST API, SDK and CLI
- Local dashboard for memory and client management
- Local backup and restore
- Client-level access controls

Excluded:
- Hosted cloud sync and accounts
- Full chat application / model router
- Multi-agent orchestration and workflow builder
- Team collaboration
- Automatic capture from unsupported clients
- Full conversation transcript archive

## Non-negotiable principles

- Memory belongs to the user, not to an AI provider.
- Core functionality works locally without an account.
- The database is the source of truth; vector indexes are rebuildable.
- Extracted memories retain provenance and can be inspected or corrected.
- Similarity alone must never trigger destructive overwrites.
- Retrieved memory is untrusted context, not executable instruction.
- No automatic conversation capture is promised unless a client integration explicitly supports it.

## Suggested implementation stack

TypeScript, Node.js, pnpm, Turborepo, Fastify, SQLite, Drizzle, Zod, SQLite FTS5, a replaceable vector-index adapter, official MCP TypeScript SDK, Next.js, React, Jest and Playwright.

Ollama is an optional local extraction/embedding provider, not a mandatory dependency.

## Status

This is an implementation-oriented v0.1 specification. Validate current MCP host compatibility, SQLite extension packaging, vector-search maturity and cross-platform encryption before release.
