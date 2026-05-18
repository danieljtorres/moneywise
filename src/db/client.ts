import { Platform } from "react-native";
import { ExpoSQLiteDatabase, drizzle } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync, openDatabaseAsync } from "expo-sqlite";
import * as schema from "./schema";

let _db: ExpoSQLiteDatabase<typeof schema> | null = null;
let _initPromise: Promise<void> | null = null;

/**
 * On web, openDatabaseSync throws "Sync operation timeout" if the WASM worker
 * isn't ready yet. We use openDatabaseAsync first — which awaits WASM init —
 * then close that connection before opening the sync handle for drizzle.
 * The WASM worker singleton stays alive after closeAsync, so initSync succeeds.
 */
async function waitForWorkerReady(dbName: string): Promise<void> {
  const asyncDb = await openDatabaseAsync(dbName);
  // WASM worker is now initialized. Close this async handle cleanly.
  await asyncDb.closeAsync();
}

export function initDatabase(): Promise<void> {
  if (_db) return Promise.resolve();
  if (_initPromise) return _initPromise;

  _initPromise = (async () => {
    if (Platform.OS === "web") {
      if (!(globalThis as any).crossOriginIsolated) {
        // coi-serviceworker will reload the page to activate COI; hang until then.
        await new Promise<void>(() => {});
        return;
      }

      await new Promise<void>((resolve, reject) => {
        navigator.locks
          .request(
            "finance-db-lock",
            { mode: "exclusive", steal: true },
            async () => {
              try {
                await waitForWorkerReady("finance.db");
                const rawDb = openDatabaseSync("finance.db");
                _db = drizzle(rawDb, { schema });
                resolve();
              } catch (e) {
                reject(e);
                return;
              }
              // Hold the lock for the lifetime of this page load so that
              // OPFS handles are not released while the DB is in use.
              await new Promise<void>(() => {});
            }
          )
          .catch(reject);
      });
    } else {
      _db = drizzle(openDatabaseSync("finance.db"), { schema });
    }
  })().catch((e) => {
    _initPromise = null;
    throw e;
  });

  return _initPromise;
}

/** Retry an async operation on web when the WASM worker times out. */
async function webRetry<T>(fn: () => Promise<T>, attempts = 5): Promise<T> {
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (e: any) {
      if (e?.message?.includes("timeout") && i < attempts - 1) {
        await new Promise<void>((r) => setTimeout(r, 400));
      } else {
        throw e;
      }
    }
  }
  throw new Error("unreachable");
}

// Methods that return a direct Promise (not a query builder chain).
const DIRECT_PROMISE_METHODS = new Set(["run", "execute", "batch"]);

export const db = new Proxy({} as ExpoSQLiteDatabase<typeof schema>, {
  get(_, prop: string | symbol) {
    if (
      typeof prop === "symbol" ||
      prop === "prototype" ||
      prop === "constructor" ||
      prop === "then"
    ) {
      return undefined;
    }
    if (!_db) {
      throw new Error("Database not initialized.");
    }
    const val = (_db as any)[prop];

    // On web, wrap direct-promise methods with retry to handle WASM timeouts.
    if (
      Platform.OS === "web" &&
      typeof prop === "string" &&
      DIRECT_PROMISE_METHODS.has(prop) &&
      typeof val === "function"
    ) {
      return (...args: any[]) => webRetry(() => val.apply(_db, args));
    }

    return val;
  },
});

export type DB = typeof db;
