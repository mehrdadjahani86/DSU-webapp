import type { DataStore } from "./types";
import { sqliteStore } from "./sqlite-store";

let _store: DataStore = sqliteStore;

export function getStore(): DataStore {
  return _store;
}

/** Test / DI hook — swap implementation without touching call sites. */
export function setStore(next: DataStore): void {
  _store = next;
}
