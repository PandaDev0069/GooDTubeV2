import type { SqlDatabase } from './sqlDatabase';
import { StorageError } from './storageError';

export interface Migration {
  /** Schema version after this migration; versions start at 1 and increase by 1. */
  readonly version: number;
  /** Statements without parameters, applied in one transaction with the version change. */
  readonly statements: readonly string[];
}

/**
 * Local well-being data (docs/02-architecture.md "Persistence"). Holds no account identifiers,
 * URLs, video IDs, search terms or browsing history: only limits, schedules and time totals.
 *
 * - Weekday mask bit 0 = Monday through bit 6 = Sunday.
 * - Minutes are minutes after local midnight (0–1439); start = end is rejected.
 * - `daily_usage.local_date` is the local calendar date, `YYYY-MM-DD`.
 * - Times in `usage_sessions` are epoch milliseconds; `counted_ms` is what the session added to
 *   `daily_usage`, and `last_sequence` makes checkpoint writes idempotent.
 */
export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    statements: [
      `CREATE TABLE app_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        daily_limit_enabled INTEGER NOT NULL DEFAULT 0 CHECK (daily_limit_enabled IN (0, 1)),
        daily_limit_minutes INTEGER NOT NULL DEFAULT 60
          CHECK (daily_limit_minutes BETWEEN 1 AND 1440)
      ) STRICT`,
      `INSERT INTO app_settings (id) VALUES (1)`,
      `CREATE TABLE blocked_windows (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        enabled INTEGER NOT NULL CHECK (enabled IN (0, 1)),
        weekday_mask INTEGER NOT NULL CHECK (weekday_mask BETWEEN 1 AND 127),
        start_minute INTEGER NOT NULL CHECK (start_minute BETWEEN 0 AND 1439),
        end_minute INTEGER NOT NULL CHECK (end_minute BETWEEN 0 AND 1439),
        CHECK (start_minute <> end_minute)
      ) STRICT`,
      `CREATE TABLE daily_usage (
        local_date TEXT PRIMARY KEY
          CHECK (local_date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
        used_ms INTEGER NOT NULL CHECK (used_ms >= 0)
      ) STRICT`,
      `CREATE TABLE usage_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        started_at INTEGER NOT NULL CHECK (started_at >= 0),
        last_checkpoint_at INTEGER NOT NULL CHECK (last_checkpoint_at >= started_at),
        ended_at INTEGER CHECK (ended_at IS NULL OR ended_at >= started_at),
        counted_ms INTEGER NOT NULL DEFAULT 0 CHECK (counted_ms >= 0),
        last_sequence INTEGER NOT NULL DEFAULT 0 CHECK (last_sequence >= 0)
      ) STRICT`,
      `CREATE INDEX usage_sessions_open ON usage_sessions (ended_at) WHERE ended_at IS NULL`,
    ],
  },
];

export const LATEST_SCHEMA_VERSION = MIGRATIONS.length;

export async function readSchemaVersion(db: SqlDatabase): Promise<number> {
  const row = await db.getFirst('PRAGMA user_version');
  const version = isRecord(row) ? row.user_version : undefined;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 0) {
    throw new StorageError('invalid-data', 'The database schema version is unreadable.');
  }
  return version;
}

/**
 * Brings the schema to the latest version, one transaction per migration (statements and
 * `user_version` change commit together). A database from a newer app version is not touched,
 * and nothing is ever dropped to "repair" a schema.
 */
export async function migrate(
  db: SqlDatabase,
  migrations: readonly Migration[] = MIGRATIONS,
): Promise<number> {
  assertSequential(migrations);
  const latest = migrations.length;
  let current = await readSchemaVersion(db);
  if (current > latest) {
    throw new StorageError(
      'schema-too-new',
      'The local data was created by a newer version of the app.',
    );
  }
  for (const migration of migrations.slice(current)) {
    try {
      await db.transaction(async (tx) => {
        for (const statement of migration.statements) {
          await tx.exec(statement);
        }
        // PRAGMA cannot take parameters; the version is a validated integer.
        await tx.exec(`PRAGMA user_version = ${migration.version}`);
      });
    } catch (error) {
      throw new StorageError('migration-failed', 'The local data could not be upgraded.', {
        cause: error,
      });
    }
    current = migration.version;
  }
  return current;
}

function assertSequential(migrations: readonly Migration[]): void {
  migrations.forEach((migration, index) => {
    if (migration.version !== index + 1) {
      throw new Error(
        `Migration ${index} has version ${migration.version}; expected ${index + 1}.`,
      );
    }
  });
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
