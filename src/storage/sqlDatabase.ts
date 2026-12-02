import { StorageError } from './storageError';

/** Values the app binds to SQL statements. Booleans are stored as 0/1 by the repositories. */
export type SqlValue = string | number | null;

export interface SqlRunResult {
  readonly changes: number;
  readonly lastInsertRowId: number;
}

/** Statement execution. Rows come back as `unknown` and are parsed by the repositories. */
export interface SqlExecutor {
  /** Runs one or more statements without parameters (schema, pragmas). */
  exec(sql: string): Promise<void>;
  run(sql: string, params?: readonly SqlValue[]): Promise<SqlRunResult>;
  /** First row, or `null` when there is none. */
  getFirst(sql: string, params?: readonly SqlValue[]): Promise<unknown>;
  getAll(sql: string, params?: readonly SqlValue[]): Promise<readonly unknown[]>;
}

export interface SqlDatabase extends SqlExecutor {
  /**
   * Runs `work` in a write transaction (`BEGIN IMMEDIATE`). It commits when `work` resolves and
   * rolls back when it rejects. `work` must use only the executor it receives: the outer database
   * waits for the transaction to finish, so calling it inside `work` would never complete.
   */
  transaction<T>(work: (tx: SqlExecutor) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

/** A single connection of a concrete SQLite binding (expo-sqlite on devices, node:sqlite in tests). */
export interface SqlConnection extends SqlExecutor {
  close(): Promise<void>;
}

/**
 * Serializes every operation on one connection. A transaction holds the queue from `BEGIN` to
 * `COMMIT`/`ROLLBACK`, so no other statement can interleave with it; this is what makes plain
 * `BEGIN IMMEDIATE` safe on a single asynchronous connection.
 */
export function createSqlDatabase(connection: SqlConnection): SqlDatabase {
  let tail: Promise<unknown> = Promise.resolve();
  let closed = false;

  const enqueue = <T>(operation: () => Promise<T>): Promise<T> => {
    const result = tail.then(() => {
      if (closed) {
        throw new StorageError('unavailable', 'The database is closed.');
      }
      return operation();
    });
    tail = result.catch(() => undefined);
    return result;
  };

  return {
    exec: (sql) => enqueue(() => connection.exec(sql)),
    run: (sql, params) => enqueue(() => connection.run(sql, params)),
    getFirst: (sql, params) => enqueue(() => connection.getFirst(sql, params)),
    getAll: (sql, params) => enqueue(() => connection.getAll(sql, params)),
    transaction: (work) =>
      enqueue(async () => {
        await connection.exec('BEGIN IMMEDIATE');
        try {
          const value = await work(connection);
          await connection.exec('COMMIT');
          return value;
        } catch (error) {
          try {
            await connection.exec('ROLLBACK');
          } catch {
            // SQLite may already have rolled back (for example after SQLITE_FULL); the original
            // error is the one worth reporting.
          }
          throw error;
        }
      }),
    close: () =>
      enqueue(async () => {
        closed = true;
        await connection.close();
      }),
  };
}
