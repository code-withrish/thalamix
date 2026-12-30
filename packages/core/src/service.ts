import { randomUUID } from "node:crypto";
import type { Db } from "./db.js";
import { findSecret } from "./secrets.js";
import type {
  ListOptions, Memory, MemorySource, MemoryStatus, MemoryType,
  SaveInput, SaveResult, SearchOptions,
} from "./types.js";

interface Row {
  id: string; content: string; type: MemoryType; scope: string; confidence: number;
  status: MemoryStatus; source_json: string; created_at: string; updated_at: string;
}

const now = () => new Date().toISOString();
const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
const MAX_CONTENT = 2000;

function toMemory(r: Row): Memory {
  return {
    id: r.id, content: r.content, type: r.type, scope: r.scope,
    confidence: r.confidence, status: r.status,
    source: JSON.parse(r.source_json) as MemorySource,
    createdAt: r.created_at, updatedAt: r.updated_at,
  };
}

// Turn free text into a safe FTS5 query: quoted terms OR-ed together.
const STOP = new Set("a an the and or of to in on for with is are was were be do does did what which who how why when where he she it his her they them their my me i you your we our this that these those about at by from as".split(" "));

function ftsQuery(text: string): string | null {
  const terms = text.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu)?.filter((t) => !STOP.has(t));
  if (!terms?.length) return null;
  return [...new Set(terms)].slice(0, 12).map((t) => `"${t}"`).join(" OR ");
}

export class MemoryService {
  constructor(private db: Db) {}

  save(input: SaveInput, clientId = "local"): SaveResult {
    const content = input.content.trim();
    if (!content) return { action: "BLOCKED", reason: "empty content" };
    if (content.length > MAX_CONTENT) return { action: "BLOCKED", reason: `content over ${MAX_CONTENT} chars` };
    const secret = findSecret(content);
    if (secret) return { action: "BLOCKED", reason: `looks like a secret (${secret}); not stored` };

    const scope = input.scope ?? "user";
    // Exact (normalized) duplicate in the same scope -> IGNORE. Similarity never overwrites.
    const dupes = this.db
      .prepare("SELECT * FROM memories WHERE scope = ? AND status = 'active'")
      .all(scope) as Row[];
    const dupe = dupes.find((r) => norm(r.content) === norm(content));
    if (dupe) return { action: "IGNORE", memory: toMemory(dupe) };

    const id = randomUUID();
    const t = now();
    const source: MemorySource = input.source ?? { sourceType: "manual", clientId, submittedAt: t };
    this.db.transaction(() => {
      this.db.prepare(
        `INSERT INTO memories(id, content, type, scope, confidence, status, source_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?)`,
      ).run(id, content, input.type ?? "fact", scope, input.confidence ?? 1, JSON.stringify(source), t, t);
      this.db.prepare("INSERT INTO memory_versions(memory_id, content, reason, created_at) VALUES (?,?,?,?)")
        .run(id, content, "created", t);
      this.event("ADD", id, clientId);
    })();
    return { action: "ADD", memory: this.get(id)! };
  }

  get(id: string): Memory | null {
    const r = this.db.prepare("SELECT * FROM memories WHERE id = ? AND status = 'active'").get(id) as Row | undefined;
    return r ? toMemory(r) : null;
  }

  update(id: string, content: string, clientId = "local"): Memory | { error: string } {
    content = content.trim();
    if (!content || content.length > MAX_CONTENT) return { error: "invalid content length" };
    const secret = findSecret(content);
    if (secret) return { error: `looks like a secret (${secret}); not stored` };
    if (!this.get(id)) return { error: "not found" };
    const t = now();
    this.db.transaction(() => {
      this.db.prepare("UPDATE memories SET content = ?, updated_at = ? WHERE id = ?").run(content, t, id);
      this.db.prepare("INSERT INTO memory_versions(memory_id, content, reason, created_at) VALUES (?,?,?,?)")
        .run(id, content, "updated", t);
      this.event("UPDATE", id, clientId);
    })();
    return this.get(id)!;
  }

  delete(id: string, clientId = "local"): boolean {
    if (!this.get(id)) return false;
    this.db.transaction(() => {
      this.db.prepare("UPDATE memories SET status = 'deleted', updated_at = ? WHERE id = ?").run(now(), id);
      this.event("DELETE", id, clientId);
    })();
    return true;
  }

  search(text: string, opts: SearchOptions = {}): Memory[] {
    const q = ftsQuery(text);
    if (!q) return [];
    const limit = Math.min(opts.limit ?? 6, 20);
    const rows = this.db.prepare(
      `SELECT m.* FROM memories_fts f JOIN memories m ON m.rowid = f.rowid
       WHERE memories_fts MATCH ? AND m.status = 'active' AND (? IS NULL OR m.scope = ?)
       ORDER BY bm25(memories_fts) LIMIT ?`,
    ).all(q, opts.scope ?? null, opts.scope ?? null, limit) as Row[];
    return rows.map(toMemory);
  }

  list(opts: ListOptions = {}): Memory[] {
    const limit = Math.min(opts.limit ?? 20, 100);
    const rows = this.db.prepare(
      `SELECT * FROM memories WHERE status = 'active'
       AND (? IS NULL OR scope = ?) AND (? IS NULL OR type = ?)
       ORDER BY updated_at DESC LIMIT ?`,
    ).all(opts.scope ?? null, opts.scope ?? null, opts.type ?? null, opts.type ?? null, limit) as Row[];
    return rows.map(toMemory);
  }

  private event(action: string, memoryId: string, clientId: string): void {
    this.db.prepare("INSERT INTO event_log(action, memory_id, client_id, at) VALUES (?,?,?,?)")
      .run(action, memoryId, clientId, now());
  }
}
