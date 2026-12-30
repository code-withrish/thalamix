import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export interface McpConfig {
  dbPath: string;
  clientId: string;
  extractionProvider?: string;
  ollamaModel?: string;
  ollamaUrl?: string;
}

export function loadConfig(
  env: NodeJS.ProcessEnv = process.env,
  userHome = homedir(),
): McpConfig {
  const legacyDbPath = join(userHome, ".orca", "orca.db");
  const defaultDbPath = existsSync(legacyDbPath)
    ? legacyDbPath
    : join(userHome, ".thalamix", "thalamix.db");

  return {
    dbPath: env.THALAMIX_DB ?? env.ORCA_DB ?? defaultDbPath,
    clientId: env.THALAMIX_CLIENT_ID ?? env.ORCA_CLIENT_ID ?? "mcp-client",
    extractionProvider:
      env.THALAMIX_EXTRACTION_PROVIDER ?? env.ORCA_EXTRACTION_PROVIDER,
    ollamaModel: env.THALAMIX_OLLAMA_MODEL ?? env.ORCA_OLLAMA_MODEL,
    ollamaUrl: env.THALAMIX_OLLAMA_URL ?? env.ORCA_OLLAMA_URL,
  };
}
