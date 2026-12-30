import type { Db } from "./db.js";
import type { ListOptions, Memory, SaveInput, SaveResult, SearchOptions } from "./types.js";
export declare class MemoryService {
    private db;
    constructor(db: Db);
    save(input: SaveInput, clientId?: string): SaveResult;
    get(id: string): Memory | null;
    update(id: string, content: string, clientId?: string): Memory | {
        error: string;
    };
    delete(id: string, clientId?: string): boolean;
    search(text: string, opts?: SearchOptions): Memory[];
    list(opts?: ListOptions): Memory[];
    private event;
}
