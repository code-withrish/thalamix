import { test } from "node:test";
import assert from "node:assert/strict";
import { OllamaExtractionProvider } from "../src/index.js";

test("Ollama provider requests structured local extraction", async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl = "";
  let requestBody: Record<string, unknown> = {};
  globalThis.fetch = async (input, init) => {
    requestUrl = String(input);
    requestBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    return new Response(JSON.stringify({
      message: { content: JSON.stringify({ memories: [{ content: "Uses pnpm", type: "fact" }] }) },
    }), { status: 200 });
  };
  try {
    const provider = new OllamaExtractionProvider({ model: "test-model" });
    assert.deepEqual(await provider.extract("Uses pnpm."), {
      memories: [{ content: "Uses pnpm", type: "fact" }],
    });
    assert.equal(requestUrl, "http://127.0.0.1:11434/api/chat");
    assert.equal(requestBody.model, "test-model");
    assert.equal(requestBody.stream, false);
    assert.ok(requestBody.format);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Ollama provider refuses a non-local endpoint", () => {
  assert.throws(
    () => new OllamaExtractionProvider({ model: "test-model", baseUrl: "https://example.com" }),
    /local machine/,
  );
});
