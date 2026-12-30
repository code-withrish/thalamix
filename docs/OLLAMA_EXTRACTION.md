# Local model extraction

ORCA exposes memory operations through its MCP server. A model does not connect to that server automatically: a compatible chat host calls ORCA's MCP tools on the model's behalf. This slice adds an opt-in extraction tool that uses a configured local Ollama model.

## Data flow

1. A caller explicitly submits text to `extract_memories`.
2. `MemoryExtractionService` calls the provider-neutral `ExtractionProvider` contract.
3. `OllamaExtractionProvider` sends the text to the local Ollama `/api/chat` endpoint with a structured JSON schema.
4. ORCA validates all returned candidates before writing any of them.
5. Candidates go through the existing secret filter and memory service. New facts are added, exact duplicates are ignored, and blocked secrets are not stored.

Extraction does not update existing memories based on model similarity. Use `update_memory` for an intentional correction. The Ollama adapter only accepts a loopback HTTP endpoint; submitted text is not sent to a remote host by this adapter.

## Configuration

Set these variables in the MCP server environment:

```text
ORCA_EXTRACTION_PROVIDER=ollama
ORCA_OLLAMA_MODEL=<an installed model name>
ORCA_OLLAMA_URL=http://127.0.0.1:11434   # optional
```

Set `ORCA_OLLAMA_MODEL` to a model available in your local Ollama installation. The adapter has been exercised with a local Ollama model, but model availability and extraction quality vary. Restart/reload the MCP server after changing its environment. If extraction is not configured, the MCP tool reports that it is disabled.

## Current limits

- Extraction runs synchronously during the MCP request; there is no durable queue, retry worker, or job-status API yet.
- Only Ollama is implemented. Other providers can implement `ExtractionProvider` without changing the memory service.
- The provider returns only content and memory type. Scope and provenance are assigned by ORCA, not trusted from model output.
- Secret filtering and exact duplicate detection are deterministic; semantic contradiction detection and human review are not implemented.
- Model output can still be incorrect. Only submit text you intend ORCA to process, and review memories with `list_memories`.
