# Thalamix MVP — Product Requirements Document

**Version:** 0.1  
**Status:** Proposed baseline  
**Product:** Thalamix

## 1. Summary

Thalamix is a local-first, open-source memory layer that allows developers and individual users to maintain portable AI context across compatible applications. Thalamix exposes memory through MCP, REST and SDK interfaces and provides a local dashboard for inspection and control.

## 2. Problem

AI context is fragmented across applications, providers, projects and sessions. Users repeatedly explain preferences and project details. Developers build one-off memory implementations that are coupled to a particular agent framework or model provider.

Thalamix aims to make memory independent of any single AI client.

## 3. Vision and positioning

**One memory. Every model. Every AI application.**

Thalamix is memory infrastructure first. A broader AI workspace and orchestration platform may be built later, but neither is required to use the MVP.

## 4. Target users

### 4.1 Developers and AI builders
Need a reusable memory service that can be integrated into agents and applications without adopting a specific model provider.

### 4.2 Individual AI power users
Use multiple AI applications and want a way to inspect and manage persistent context locally.

## 5. Jobs to be done

- Save a useful fact once and retrieve it from another compatible AI client.
- Correct or delete an inaccurate memory.
- Understand where a memory came from.
- Keep project context separate from global user preferences.
- Integrate memory into an application using standard interfaces.
- Run core functionality without a Thalamix account or hosted dependency.

## 6. MVP goals

1. Prove cross-client memory retrieval.
2. Provide reliable local persistence.
3. Make memory provenance and user control visible.
4. Support developer integration through MCP, REST and SDK.
5. Provide a simple non-technical onboarding path through the dashboard.

## 7. Functional requirements

| ID | Requirement | Priority | Acceptance criteria |
|---|---|---:|---|
| FR-01 | Local initialization | P0 | `thalamix init` creates config and database locally |
| FR-02 | Local service | P0 | `thalamix start` starts a loopback-only service |
| FR-03 | Memory CRUD | P0 | Create, read, update, list and delete memories |
| FR-04 | Provenance | P0 | Each memory records source type and available client/conversation identifiers |
| FR-05 | Extraction submission | P0 | Client can submit conversation turns for extraction |
| FR-06 | Async extraction | P0 | Jobs persist and expose status/retry information |
| FR-07 | Secret filtering | P0 | Test credentials and obvious secrets are blocked before persistence |
| FR-08 | Reconciliation | P0 | Add/update/ignore/review decisions; no overwrite based on similarity alone |
| FR-09 | Keyword retrieval | P0 | Search works using SQLite FTS5 |
| FR-10 | MCP integration | P0 | Compatible MCP client can search and save authorized memories |
| FR-11 | REST API | P0 | Local API supports memory operations and search |
| FR-12 | Client permissions | P0 | Client scopes are enforced consistently across interfaces |
| FR-13 | Dashboard | P0 | User can inspect, search, edit and delete memories |
| FR-14 | Vector retrieval | P1 | Optional vector index improves retrieval when configured |
| FR-15 | Ollama provider | P1 | Local model can perform extraction/embedding through provider interfaces |
| FR-16 | Backup/restore | P1 | User can export and restore memory data |
| FR-17 | Audit history | P1 | Memory mutations and important access events are inspectable |

## 8. Non-functional requirements

- **Local-first:** core operation requires no account or cloud service.
- **Privacy:** no outbound requests unless a provider is explicitly configured.
- **Security:** loopback binding by default, per-client credentials, scoped permissions.
- **Reliability:** durable extraction jobs, retry limits and recoverable failures.
- **Portability:** database and backup format documented; vector index rebuildable.
- **Maintainability:** modular monolith with package boundaries and contract tests.
- **Performance:** define measurable latency targets after a representative local benchmark; do not claim targets before measurement.
- **Accessibility:** dashboard keyboard navigation, labels and readable contrast.
- **Cross-platform:** target Windows, macOS and Linux; validate native dependencies on each.

## 9. User journeys

### Developer
1. Install Thalamix.
2. Run `thalamix init`.
3. Run `thalamix start`.
4. Register an MCP/REST client and assign scopes.
5. Configure the client using generated connection instructions.
6. Save and retrieve memories.
7. Inspect records and provenance in the dashboard.

### Individual user
1. Install and launch Thalamix.
2. Open the local dashboard.
3. Connect a supported AI client.
4. Review what information may be submitted.
5. Inspect, correct or delete extracted memories.

## 10. MVP scope exclusions

- General-purpose chatbot.
- Model routing or provider marketplace.
- Multi-agent execution engine.
- Visual workflow builder.
- Hosted cloud sync, accounts or team workspaces.
- Full transcript archival.
- Automatic browser scraping or unrestricted conversation capture.
- Knowledge graph as a required storage layer.

## 11. Product behavior and trust

- Explicitly distinguish manual memories from extracted memories.
- Show source and timestamps.
- Ambiguous changes should be marked for review.
- Deletion must remove a memory from retrieval immediately.
- Permanent purge and backup retention behavior must be documented.
- Retrieved memories must be labeled as untrusted context when passed to a model.
- Thalamix must not imply that MCP connection grants access to a host's entire conversation history. Each client must explicitly submit supported content.

## 12. Success metrics

Initial release metrics:
- Cross-client retrieval acceptance test passes.
- Memory survives service restart.
- User can identify the source of each extracted memory.
- User can delete a memory and verify it is no longer retrievable.
- No critical authorization bypass in interface-level tests.
- Installation and restore procedures pass on supported operating systems.

Collect opt-in, privacy-preserving product telemetry only if designed and disclosed later. Telemetry is not required for MVP.

## 13. Release definition

v0.1 is releasable when P0 requirements pass, documentation is complete, supported MCP hosts are tested and known platform limitations are disclosed.
