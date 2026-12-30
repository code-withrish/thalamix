import type { MemoryType } from "./types.js";
import type { MemoryService } from "./service.js";

const MEMORY_TYPES = new Set<MemoryType>(["preference", "fact", "project", "person"]);
const MAX_SOURCE_TEXT = 20_000;
const MAX_CANDIDATES = 20;
const MAX_CONTENT = 2_000;

export interface ExtractionProvider {
  extract(text: string): Promise<unknown>;
}

export interface ExtractionInput {
  text: string;
  scope?: string;
  clientId: string;
}

export type ExtractionResult =
  | { action: "ADD" | "IGNORE"; id: string }
  | { action: "BLOCKED"; reason: string };

interface MemoryCandidate {
  content: string;
  type: MemoryType;
}

function parseCandidates(value: unknown): MemoryCandidate[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Extraction provider returned an invalid response");
  }
  const response = value as Record<string, unknown>;
  if (Object.keys(response).some((key) => key !== "memories")) {
    throw new Error("Extraction provider returned unexpected response fields");
  }
  const memories = response.memories;
  if (!Array.isArray(memories) || memories.length > MAX_CANDIDATES) {
    throw new Error(`Extraction provider must return up to ${MAX_CANDIDATES} memories`);
  }

  return memories.map((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new Error(`Extraction provider returned an invalid memory at index ${index}`);
    }
    const candidate = item as Record<string, unknown>;
    if (
      Object.keys(candidate).some((key) => key !== "content" && key !== "type") ||
      typeof candidate.content !== "string" ||
      !candidate.content.trim() ||
      candidate.content.trim().length > MAX_CONTENT ||
      typeof candidate.type !== "string" ||
      !MEMORY_TYPES.has(candidate.type as MemoryType)
    ) {
      throw new Error(`Extraction provider returned an invalid memory at index ${index}`);
    }
    return { content: candidate.content.trim(), type: candidate.type as MemoryType };
  });
}

export class MemoryExtractionService {
  constructor(
    private readonly provider: ExtractionProvider,
    private readonly memories: MemoryService,
  ) {}

  async extractAndSave(input: ExtractionInput): Promise<ExtractionResult[]> {
    const text = input.text.trim();
    if (!text || text.length > MAX_SOURCE_TEXT) {
      throw new Error(`Submitted text must be between 1 and ${MAX_SOURCE_TEXT} characters`);
    }

    const candidates = parseCandidates(await this.provider.extract(text));
    const submittedAt = new Date().toISOString();
    return candidates.map((candidate) => {
      const saved = this.memories.save({
        ...candidate,
        scope: input.scope,
        source: { sourceType: "conversation", clientId: input.clientId, submittedAt },
      }, input.clientId);
      if (saved.action === "BLOCKED") return { action: "BLOCKED", reason: saved.reason };
      return { action: saved.action, id: saved.memory.id };
    });
  }
}
