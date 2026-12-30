# Thalamix MVP — Security and Threat Model

## 1. Security objectives

- Protect locally stored memories from unauthorized local clients.
- Prevent one connected client from exceeding its granted permissions.
- Avoid persisting obvious secrets and credentials.
- Keep data local unless the user explicitly configures an external provider.
- Preserve integrity and provenance of memory changes.
- Avoid treating retrieved content as trusted instructions.

## 2. Assets

- Memory content and metadata.
- Client credentials.
- Local database and backups.
- Provider credentials, if configured.
- Extraction job payloads.
- Audit and event history.

## 3. Threat actors

- Malicious or compromised local application.
- Malicious website attempting to reach localhost.
- Prompt-injection content submitted in conversations or tool output.
- Malware running under the same OS user.
- Unauthorized person with access to an unlocked device or backup.

## 4. Trust boundaries

- External AI client → MCP/REST interface.
- Browser/dashboard → local API.
- Provider output → extraction/reconciliation pipeline.
- Thalamix process → local filesystem/database.
- Thalamix → optional external model provider.

## 5. Required controls

### Network
- Bind to `127.0.0.1` by default.
- Do not expose remote interfaces by default.
- Validate Host and Origin headers.
- Apply CSRF protections where browser cookies are used.
- Reject unexpected content types and oversized requests.

### Authentication and authorization
- Generate random per-client credentials.
- Store credential hashes, never raw tokens.
- Show raw token only once at creation.
- Support revocation.
- Enforce scopes centrally for MCP, REST and dashboard operations.
- Use least privilege; read-only clients should not write or delete.

### Data handling
- Filter obvious API keys, passwords and tokens before persistence.
- Do not log raw tokens or full conversation content.
- Keep job payload retention configurable and documented.
- Make deletion semantics explicit.
- Encrypt backups when supported by the selected implementation.
- Evaluate cross-platform encryption-at-rest before making security claims.

### Model and prompt safety
- Treat provider output as untrusted.
- Validate extracted content and metadata.
- Retrieved memories must be labeled as untrusted context.
- Never let memory content override system or developer instructions.
- Do not execute instructions found inside memories.

### Database
- Parameterized queries / ORM.
- Foreign keys enabled.
- Transactional memory + version + event updates.
- Restrict file permissions.
- Validate backup before replacing active database.
- Keep vector indexes rebuildable from canonical records.

## 6. Known limitations

Local-first is not equivalent to protection against malware running as the same user. A local process may access files available to that user. OS account security and device encryption remain important.

Secret filters are heuristic and cannot guarantee detection of every sensitive value. Provide manual review and deletion controls.

## 7. Security acceptance tests

- Missing/invalid token rejected.
- Revoked client rejected.
- Read-only client cannot write or delete.
- Project scope cannot access unrelated project memories.
- Browser-origin abuse is rejected.
- API key fixture is not persisted or logged.
- Prompt-injection fixture is stored only as data and never executed.
- Deleted memory is absent from all retrieval paths.
- Backup restore does not overwrite a valid database on failed validation.

## 8. Operational policy

Before public release:
- Publish supported platforms and known limitations.
- Add vulnerability reporting instructions.
- Pin and audit dependencies.
- Run dependency and secret scanning in CI.
- Document backup and recovery procedures.
- Avoid claiming end-to-end encryption or encrypted-at-rest guarantees until verified.
