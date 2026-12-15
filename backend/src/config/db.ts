import { Pool, type QueryResultRow } from "pg";
import { env } from "./env.js";

export const pool = new Pool({
    connectionString: env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
});

pool.on("error", (err) => {
    console.error("Unexpected database error:", err.message);
});

export async function query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params: unknown[] = []
) {
    return pool.query<T>(text, params);
}

export async function testConnection(): Promise<void> {
    const { rows } = await query<{ db: string; now: Date }>(
        "SELECT current_database() AS db, NOW() AS now"
    );
    const row = rows[0];
    if (!row) {
        throw new Error("Database connection test returned no result");
    }
    console.log(`Database connected: ${row.db} at ${row.now.toISOString()}`);
}