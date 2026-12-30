import { test } from "node:test";
import assert from "node:assert/strict";
import { openDb } from "../src/db.js";
import { MemoryService } from "../src/service.js";

const svc = () => new MemoryService(openDb(":memory:"));

test("save, search, restart-safe fields", () => {
  const s = svc();
  const r = s.save({ content: "Prefers TypeScript over Go for the memory project", type: "preference" });
  assert.equal(r.action, "ADD");
  const hits = s.search("which language does the user prefer typescript");
  assert.equal(hits.length, 1);
  assert.equal(hits[0].type, "preference");
});

test("exact duplicate is ignored", () => {
  const s = svc();
  s.save({ content: "Lives in Bengaluru" });
  assert.equal(s.save({ content: "  lives in   bengaluru " }).action, "IGNORE");
  assert.equal(s.list().length, 1);
});

test("secrets are blocked and never stored", () => {
  const s = svc();
  for (const bad of [
    "my password: hunter22222",
    "key sk-abcdefghijklmnopqrstuvwx",
    "card 4111 1111 1111 1111",
  ]) assert.equal(s.save({ content: bad }).action, "BLOCKED");
  assert.equal(s.list().length, 0);
});

test("update keeps history and re-indexes search", () => {
  const s = svc();
  const r = s.save({ content: "Works at Acme" });
  assert.equal(r.action, "ADD");
  const id = (r as { memory: { id: string } }).memory.id;
  s.update(id, "Works at Globex");
  assert.equal(s.search("acme").length, 0);
  assert.equal(s.search("globex").length, 1);
});

test("deleted memories are not retrievable", () => {
  const s = svc();
  const r = s.save({ content: "Likes filter coffee" }) as { memory: { id: string } };
  assert.ok(s.delete(r.memory.id));
  assert.equal(s.search("coffee").length, 0);
  assert.equal(s.list().length, 0);
});

test("scope filter is enforced", () => {
  const s = svc();
  s.save({ content: "Uses pnpm workspaces", scope: "project:thalamix" });
  assert.equal(s.search("pnpm", { scope: "user" }).length, 0);
  assert.equal(s.search("pnpm", { scope: "project:thalamix" }).length, 1);
});

test("hostile query text cannot break FTS", () => {
  const s = svc();
  assert.deepEqual(s.search('") OR 1=1 -- NEAR('), []);
});

test("natural-language query matches via stemming and stopwords", () => {
  const s = svc();
  s.save({ content: "Prefers TypeScript for the memory layer" });
  assert.equal(s.search("what language does he prefer").length, 1); // "prefer" stems to "prefers"
  assert.equal(s.search("which tool does he use").length, 0); // no shared stem
});
