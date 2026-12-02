import { deleteDatabaseAsync, openDatabaseAsync, type SQLiteBindValue } from 'expo-sqlite';

import { APP_DATABASE_NAME } from './appDatabase';
import type { SqlConnection, SqlValue } from './sqlDatabase';

/** expo-sqlite binding for devices (and Expo Go, which includes expo-sqlite). */
export async function openExpoConnection(): Promise<SqlConnection> {
  const db = await openDatabaseAsync(APP_DATABASE_NAME);
  const bind = (params: readonly SqlValue[] = []): SQLiteBindValue[] => [...params];
  return {
    exec: (sql) => db.execAsync(sql),
    run: async (sql, params) => {
      const result = await db.runAsync(sql, bind(params));
      return { changes: result.changes, lastInsertRowId: result.lastInsertRowId };
    },
    getFirst: async (sql, params) => (await db.getFirstAsync<unknown>(sql, bind(params))) ?? null,
    getAll: (sql, params) => db.getAllAsync<unknown>(sql, bind(params)),
    close: () => db.closeAsync(),
  };
}

/** Deletes the database file (recovery after the user confirms). The database must be closed. */
export function deleteExpoDatabase(): Promise<void> {
  return deleteDatabaseAsync(APP_DATABASE_NAME);
}
