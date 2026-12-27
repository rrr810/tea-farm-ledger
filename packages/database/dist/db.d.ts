export type DbClient = {
    query: (text: string, params?: unknown[]) => Promise<{
        rows: unknown[];
        rowCount: number | null;
    }>;
    end?: () => Promise<void>;
    type: "pg" | "pglite" | "turso";
    raw?: unknown;
};
export declare function getDb(): Promise<DbClient>;
export declare function closeDb(): Promise<void>;
export declare function withTransaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T>;
export declare function createTestDb(): Promise<DbClient>;
//# sourceMappingURL=db.d.ts.map