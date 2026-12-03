import { migrate } from './migrations';
import { createSqlDatabase, type SqlConnection, type SqlDatabase } from './sqlDatabase';
import { StorageError } from './storageError';

/** File name of the app's database in the platform's private app storage. */
export const APP_DATABASE_NAME = 'goodtube.db';

export type OpenConnection = () => Promise<SqlConnection>;

/**
 * Opens the database, sets connection options and migrates the schema. Any failure is reported
 * as a `StorageError`, and the connection is closed again so a retry starts cleanly.
 */
export async function openAppDatabase(openConnection: OpenConnection): Promise<SqlDatabase> {
  let connection: SqlConnection;
  try {
    connection = await openConnection();
  } catch (error) {
    throw new StorageError('unavailable', 'The local database could not be opened.', {
      cause: error,
    });
  }
  const db = createSqlDatabase(connection);
  try {
    // A write waits up to 3 s for another connection's write instead of failing at once (two
    // connections exist briefly when an Android activity relaunch replaces the engine, M6.1). WAL
    // keeps reads available during the short checkpoint writes; foreign keys are unused today but
    // enabled so future migrations cannot forget them.
    await db.exec(
      'PRAGMA busy_timeout = 3000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;',
    );
    await migrate(db);
    return db;
  } catch (error) {
    await db.close().catch(() => undefined);
    if (error instanceof StorageError) {
      throw error;
    }
    throw new StorageError('unavailable', 'The local database could not be prepared.', {
      cause: error,
    });
  }
}
