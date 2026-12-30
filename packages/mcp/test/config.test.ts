import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { loadConfig } from "../src/config.js";

function withHome(run: (home: string) => void): void {
  const home = mkdtempSync(join(tmpdir(), "thalamix-config-"));
  try {
    run(home);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
}

test("Thalamix environment variables take precedence over legacy ORCA variables", () => {
  withHome((home) => {
    const config = loadConfig({
      THALAMIX_DB: "thalamix.db",
      ORCA_DB: "orca.db",
      THALAMIX_CLIENT_ID: "thalamix-client",
      ORCA_CLIENT_ID: "orca-client",
      THALAMIX_EXTRACTION_PROVIDER: "ollama",
      ORCA_EXTRACTION_PROVIDER: "disabled",
      THALAMIX_OLLAMA_MODEL: "new-model",
      ORCA_OLLAMA_MODEL: "old-model",
      THALAMIX_OLLAMA_URL: "http://127.0.0.1:11435",
      ORCA_OLLAMA_URL: "http://127.0.0.1:11434",
    }, home);

    assert.deepEqual(config, {
      dbPath: "thalamix.db",
      clientId: "thalamix-client",
      extractionProvider: "ollama",
      ollamaModel: "new-model",
      ollamaUrl: "http://127.0.0.1:11435",
    });
  });
});

test("legacy ORCA environment variables remain supported", () => {
  withHome((home) => {
    const config = loadConfig({
      ORCA_DB: "legacy.db",
      ORCA_CLIENT_ID: "legacy-client",
      ORCA_EXTRACTION_PROVIDER: "ollama",
      ORCA_OLLAMA_MODEL: "legacy-model",
      ORCA_OLLAMA_URL: "http://127.0.0.1:11434",
    }, home);

    assert.deepEqual(config, {
      dbPath: "legacy.db",
      clientId: "legacy-client",
      extractionProvider: "ollama",
      ollamaModel: "legacy-model",
      ollamaUrl: "http://127.0.0.1:11434",
    });
  });
});

test("existing ORCA database stays in use; new installs get the Thalamix path", () => {
  withHome((home) => {
    const legacyDbPath = join(home, ".orca", "orca.db");
    mkdirSync(dirname(legacyDbPath), { recursive: true });
    writeFileSync(legacyDbPath, "");

    assert.equal(loadConfig({}, home).dbPath, legacyDbPath);

    rmSync(legacyDbPath);
    assert.equal(loadConfig({}, home).dbPath, join(home, ".thalamix", "thalamix.db"));
  });
});
