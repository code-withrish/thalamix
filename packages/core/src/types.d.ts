export type MemoryType = "preference" | "fact" | "project" | "person";
export type MemoryStatus = "active" | "deleted" | "archived";
export interface MemorySource {
    sourceType: "manual" | "conversation" | "import";
    clientId?: string;
    conversationId?: string;
    submittedAt?: string;
}
export interface Memory {
    id: string;
    content: string;
    type: MemoryType;
    scope: string;
    confidence: number;
    status: MemoryStatus;
    source: MemorySource;
    createdAt: string;
    updatedAt: string;
}
export interface SaveInput {
    content: string;
    type?: MemoryType;
    scope?: string;
    confidence?: number;
    source?: MemorySource;
}
export type SaveResult = {
    action: "ADD" | "IGNORE";
    memory: Memory;
} | {
    action: "BLOCKED";
    reason: string;
};
export interface SearchOptions {
    scope?: string;
    limit?: number;
}
export interface ListOptions {
    scope?: string;
    type?: MemoryType;
    limit?: number;
}
