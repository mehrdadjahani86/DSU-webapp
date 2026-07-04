/**
 * Thin compatibility shim over the DataStore interface.
 * All business logic in engine.ts continues to call getDB() and mutate()
 * unchanged. The actual storage backend is SqliteStore (Prisma + SQLite).
 * To swap to PostgreSQL in the future: update store/index.ts only.
 */
import type { DB } from "./types";
import { getStore } from "./store";

export async function getDB(): Promise<DB> {
  return getStore().loadSnapshot();
}

export function mutate<T>(fn: (db: DB) => T | Promise<T>): Promise<T> {
  return getStore().transaction(fn);
}
