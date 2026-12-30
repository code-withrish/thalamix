import { test } from "node:test";
import assert from "node:assert/strict";
import { MemoryExtractionService, openDb, MemoryService } from "../src/index.js";

test("extraction saves new candidates, ignores duplicates, and filters secrets", async () => {
  const memories = new MemoryService(openDb(":memory:"));
  const extraction = new MemoryExtractionService({
    async extract() {
      return {
        memories: [
          { content: "Prefers TypeScript", type: "preference" },
          { content: "Prefers TypeScript", type: "preference" },
          { content: "password: hunter2222222", type: "fact" },
        ],
      };
    },
  }, memories);

  const results = await extraction.extractAndSave({
    text: "The user prefers TypeScript.",
    clientId: "test-client",
  });
  assert.deepEqual(results.map((result) => result.action), ["ADD", "IGNORE", "BLOCKED"]);
  assert.equal(memories.list().length, 1);
});

test("invalid provider output is rejected before any candidate is saved", async () => {
  const memories = new MemoryService(openDb(":memory:"));
  const extraction = new MemoryExtractionService({
    async extract() {
      return {
        memories: [
          { content: "Uses pnpm", type: "fact" },
          { content: "Unsupported type", type: "secret" },
        ],
      };
    },
  }, memories);

  await assert.rejects(
    extraction.extractAndSave({ text: "test input", clientId: "test-client" }),
    /invalid memory/,
  );
  assert.equal(memories.list().length, 0);
});
