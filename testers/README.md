# Client smoke-test examples

These are examples, not ready-to-run configs. Replace the path and model
placeholders with values for your machine. Build ORCA first from the repository
root with `pnpm install` and `pnpm build`.

## Cursor

Copy [`cursor.mcp.json`](./cursor.mcp.json) into Cursor's MCP config, typically
`%USERPROFILE%\.cursor\mcp.json`. Replace
`C:\\PATH\\TO\\ORCA\\packages\\mcp\\dist\\server.js` with the full path to this
repository's built MCP server. Restart or reload Cursor after saving.

The Ollama variables enable the optional `extract_memories` tool. Set
`YOUR_INSTALLED_OLLAMA_MODEL` to a model available in your local Ollama
installation. To test only ordinary save/search tools, remove
`ORCA_EXTRACTION_PROVIDER` and `ORCA_OLLAMA_MODEL`.

## Claude Code

In PowerShell, replace the path and model placeholders, then run this as one
command:

```powershell
claude mcp add orca --scope user -e ORCA_CLIENT_ID=claude-code -e ORCA_EXTRACTION_PROVIDER=ollama -e "ORCA_OLLAMA_MODEL=YOUR_INSTALLED_OLLAMA_MODEL" -- node "C:\PATH\TO\ORCA\packages\mcp\dist\server.js"
```

For save/search only, omit `ORCA_EXTRACTION_PROVIDER` and `ORCA_OLLAMA_MODEL`.
Verify registration with `claude mcp list`, then reconnect in Claude Code or
restart it.

## Cross-client check

Both clients use `~/.orca/orca.db` by default. If either config sets
`ORCA_DB`, set the same database path for both clients.

1. In one client, call `save_memory` with a unique harmless test fact.
2. In the other client, call `search_memory` with a phrase from that fact.
3. Confirm the result appears, then call `delete_memory` with its returned ID
   to remove the test memory.
4. To check Ollama extraction as well, call `extract_memories` with text you
   explicitly want processed, then search for one of the returned facts.

These examples assume a trusted local machine. ORCA does not enforce
per-client permissions yet, so configured clients share access to the
database.
