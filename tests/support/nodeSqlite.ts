import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

import type { SqlConnection, SqlValue } from '@/storage/sqlDatabase';

export interface NodeConnectionOptions {
  /** File path, or `:memory:` (default). */
  readonly path?: string;
  /** Throws a simulated SQLite error for statements matching this pattern. */
  readonly failWhen?: (sql: string) => boolean;
  /** Awaited before each statement; lets a test hold a statement (a slow disk). */
  readonly before?: (sql: string) => Promise<void> | undefined;
}

/**
 * A real SQLite engine (Node's built-in `node:sqlite`) behind the app's connection interface, so
 * repository tests exercise actual SQL, constraints and transactions instead of a mock.
 */
export function openNodeConnection(options: NodeConnectionOptions = {}): SqlConnection & {
  readonly raw: DatabaseSync;
} {
  const raw = new DatabaseSync(options.path ?? ':memory:');
  const check = async (sql: string) => {
    await options.before?.(sql);
    if (options.failWhen?.(sql) === true) {
      throw new Error('SQLITE_IOERR: simulated failure');
    }
  };
  const bind = (params: readonly SqlValue[] = []): SQLInputValue[] => [...params];
  return {
    raw,
    exec: async (sql) => {
      await check(sql);
      raw.exec(sql);
    },
    run: async (sql, params) => {
      await check(sql);
      const result = raw.prepare(sql).run(...bind(params));
      return { changes: Number(result.changes), lastInsertRowId: Number(result.lastInsertRowid) };
    },
    getFirst: async (sql, params) => {
      await check(sql);
      return raw.prepare(sql).get(...bind(params)) ?? null;
    },
    getAll: async (sql, params) => {
      await check(sql);
      return raw.prepare(sql).all(...bind(params));
    },
    close: async () => {
      raw.close();
    },
  };
}
