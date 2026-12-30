import { randomUUID } from "node:crypto";
import { findSecret } from "./secrets.js";
const now = () => new Date().toISOString();
const norm = (s) => s.trim().replace(/\s+/g, " ").toLowerCase();
const MAX_CONTENT = 2000;
function toMemory(r) {
    return {
        id: r.id, content: r.content, type: r.type, scope: r.scope,
        confidence: r.confidence, status: r.status,
        source: JSON.parse(r.source_json),
        createdAt: r.created_at, updatedAt: r.updated_at,
    };
}
// Turn free text into a safe FTS5 query: quoted terms OR-ed together.
function ftsQuery(text) {
    const terms = text.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu);
    if (!terms?.length)
        return null;
    return [...new Set(terms)].slice(0, 12).map((t) => `"${t}"`).join(" OR ");
}
export class MemoryService {
    db;
    constructor(db) {
        this.db = db;
    }
    save(input, clientId = "local") {
        const content = input.content.trim();
        if (!content)
            return { action: "BLOCKED", reason: "empty content" };
        if (content.length > MAX_CONTENT)
            return { action: "BLOCKED", reason: `content over ${MAX_CONTENT} chars` };
        const secret = findSecret(content);
        if (secret)
            return { action: "BLOCKED", reason: `looks like a secret (${secret}); not stored` };
        const scope = input.scope ?? "user";
        // Exact (normalized) duplicate in the same scope -> IGNORE. Similarity never overwrites.
        const dupes = this.db
            .prepare("SELECT * FROM memories WHERE scope = ? AND status = 'active'")
            .all(scope);
        const dupe = dupes.find((r) => norm(r.content) === norm(content));
        if (dupe)
            return { action: "IGNORE", memory: toMemory(dupe) };
        const id = randomUUID();
        const t = now();
        const source = input.source ?? { sourceType: "manual", clientId, submittedAt: t };
        this.db.transaction(() => {
            this.db.prepare(`INSERT INTO memories(id, content, type, scope, confidence, status, source_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'active', ?, ?, ?)`).run(id, content, input.type ?? "fact", scope, input.confidence ?? 1, JSON.stringify(source), t, t);
            this.db.prepare("INSERT INTO memory_versions(memory_id, content, reason, created_at) VALUES (?,?,?,?)")
                .run(id, content, "created", t);
            this.event("ADD", id, clientId);
        })();
        return { action: "ADD", memory: this.get(id) };
    }
    get(id) {
        const r = this.db.prepare("SELECT * FROM memories WHERE id = ? AND status = 'active'").get(id);
        return r ? toMemory(r) : null;
    }
    update(id, content, clientId = "local") {
        content = content.trim();
        if (!content || content.length > MAX_CONTENT)
            return { error: "invalid content length" };
        const secret = findSecret(content);
        if (secret)
            return { error: `looks like a secret (${secret}); not stored` };
        if (!this.get(id))
            return { error: "not found" };
        const t = now();
        this.db.transaction(() => {
            this.db.prepare("UPDATE memories SET content = ?, updated_at = ? WHERE id = ?").run(content, t, id);
            this.db.prepare("INSERT INTO memory_versions(memory_id, content, reason, created_at) VALUES (?,?,?,?)")
                .run(id, content, "updated", t);
            this.event("UPDATE", id, clientId);
        })();
        return this.get(id);
    }
    delete(id, clientId = "local") {
        if (!this.get(id))
            return false;
        this.db.transaction(() => {
            this.db.prepare("UPDATE memories SET status = 'deleted', updated_at = ? WHERE id = ?").run(now(), id);
            this.event("DELETE", id, clientId);
        })();
        return true;
    }
    search(text, opts = {}) {
        const q = ftsQuery(text);
        if (!q)
            return [];
        const limit = Math.min(opts.limit ?? 6, 20);
        const rows = this.db.prepare(`SELECT m.* FROM memories_fts f JOIN memories m ON m.rowid = f.rowid
       WHERE memories_fts MATCH ? AND m.status = 'active' AND (? IS NULL OR m.scope = ?)
       ORDER BY bm25(memories_fts) LIMIT ?`).all(q, opts.scope ?? null, opts.scope ?? null, limit);
        return rows.map(toMemory);
    }
    list(opts = {}) {
        const limit = Math.min(opts.limit ?? 20, 100);
        const rows = this.db.prepare(`SELECT * FROM memories WHERE status = 'active'
       AND (? IS NULL OR scope = ?) AND (? IS NULL OR type = ?)
       ORDER BY updated_at DESC LIMIT ?`).all(opts.scope ?? null, opts.scope ?? null, opts.type ?? null, opts.type ?? null, limit);
        return rows.map(toMemory);
    }
    event(action, memoryId, clientId) {
        this.db.prepare("INSERT INTO event_log(action, memory_id, client_id, at) VALUES (?,?,?,?)")
            .run(action, memoryId, clientId, now());
    }
}
