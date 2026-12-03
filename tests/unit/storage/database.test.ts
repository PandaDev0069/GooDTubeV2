import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { openAppDatabase } from '@/storage/appDatabase';
import {
  LATEST_SCHEMA_VERSION,
  migrate,
  readSchemaVersion,
  type Migration,
} from '@/storage/migrations';
import { createSqlDatabase, type SqlDatabase } from '@/storage/sqlDatabase';
import { StorageError, toStorageError } from '@/storage/storageError';

import { openNodeConnection } from '../../support/nodeSqlite';

const tempDirs: string[] = [];

function tempFile(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'goodtube-db-'));
  tempDirs.push(dir);
  return path.join(dir, 'goodtube.db');
}

afterAll(() => {
  for (const dir of tempDirs) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

async function tableNames(db: SqlDatabase): Promise<string[]> {
  const rows = await db.getAll(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  );
  return rows.map((row) => String((row as { name: unknown }).name));
}

describe('database creation and migrations', () => {
  it('creates the schema at the latest version with default settings', async () => {
    const db = await openAppDatabase(async () => openNodeConnection());
    expect(await readSchemaVersion(db)).toBe(LATEST_SCHEMA_VERSION);
    expect(await tableNames(db)).toEqual([
      'app_settings',
      'blocked_windows',
      'daily_usage',
      'usage_sessions',
    ]);
    expect(await db.getFirst('SELECT * FROM app_settings')).toEqual(
      expect.objectContaining({ id: 1, daily_limit_enabled: 0, daily_limit_minutes: 60 }),
    );
    await db.close();
  });

  it('stores nothing that identifies an account, video or page', async () => {
    const db = await openAppDatabase(async () => openNodeConnection());
    const columns = await db.getAll(
      `SELECT m.name AS table_name, p.name AS column_name
       FROM sqlite_master m JOIN pragma_table_info(m.name) p
       WHERE m.type = 'table' AND m.name NOT LIKE 'sqlite_%'`,
    );
    const names = columns.map((row) => String((row as { column_name: unknown }).column_name));
    for (const name of names) {
      expect(name).not.toMatch(/url|video|title|search|query|account|email|cookie|token/i);
    }
    await db.close();
  });

  it('re-running migrations on a current database changes nothing', async () => {
    const db = await openAppDatabase(async () => openNodeConnection());
    await db.run('UPDATE app_settings SET daily_limit_minutes = 15');
    expect(await migrate(db)).toBe(LATEST_SCHEMA_VERSION);
    expect(await db.getFirst('SELECT daily_limit_minutes AS m FROM app_settings')).toEqual(
      expect.objectContaining({ m: 15 }),
    );
    await db.close();
  });

  it('keeps data across reopening the same file (process restart)', async () => {
    const file = tempFile();
    const first = await openAppDatabase(async () => openNodeConnection({ path: file }));
    await first.run('UPDATE app_settings SET daily_limit_enabled = 1, daily_limit_minutes = 45');
    await first.close();
    const second = await openAppDatabase(async () => openNodeConnection({ path: file }));
    expect(await second.getFirst('SELECT * FROM app_settings')).toEqual(
      expect.objectContaining({ daily_limit_enabled: 1, daily_limit_minutes: 45 }),
    );
    expect(await second.getFirst('PRAGMA journal_mode')).toEqual({ journal_mode: 'wal' });
    // A second connection's write waits instead of failing at once (engine handover, M6.1).
    expect(await second.getFirst('PRAGMA busy_timeout')).toEqual({ timeout: 3000 });
    await second.close();
  });

  it('applies a later migration to an existing database without losing data', async () => {
    const db = createSqlDatabase(openNodeConnection());
    const v1: Migration = { version: 1, statements: ['CREATE TABLE t (x INTEGER) STRICT'] };
    const v2: Migration = { version: 2, statements: ['ALTER TABLE t ADD COLUMN y INTEGER'] };
    await migrate(db, [v1]);
    await db.run('INSERT INTO t (x) VALUES (7)');
    expect(await migrate(db, [v1, v2])).toBe(2);
    expect(await db.getFirst('SELECT x, y FROM t')).toEqual({ x: 7, y: null });
  });

  it('rolls back a failed migration completely and keeps the previous version', async () => {
    const db = createSqlDatabase(openNodeConnection());
    const v1: Migration = { version: 1, statements: ['CREATE TABLE t (x INTEGER) STRICT'] };
    const broken: Migration = {
      version: 2,
      statements: ['CREATE TABLE partial (x INTEGER)', 'NOT VALID SQL'],
    };
    await migrate(db, [v1]);
    await expect(migrate(db, [v1, broken])).rejects.toMatchObject({ code: 'migration-failed' });
    expect(await readSchemaVersion(db)).toBe(1);
    expect(await tableNames(db)).toEqual(['t']);
  });

  it('refuses a database from a newer app version and leaves it untouched', async () => {
    const file = tempFile();
    const connection = openNodeConnection({ path: file });
    connection.raw.exec('PRAGMA user_version = 99; CREATE TABLE future (x INTEGER);');
    connection.raw.close();
    await expect(
      openAppDatabase(async () => openNodeConnection({ path: file })),
    ).rejects.toMatchObject({ code: 'schema-too-new' });
    const check = openNodeConnection({ path: file });
    expect(check.raw.prepare('PRAGMA user_version').get()).toEqual({ user_version: 99 });
    check.raw.close();
  });

  it('rejects non-sequential migration lists (programming error)', async () => {
    const db = createSqlDatabase(openNodeConnection());
    await expect(migrate(db, [{ version: 2, statements: [] }])).rejects.toThrow(/expected 1/);
  });
});

describe('safe initialization', () => {
  it('reports an open failure as unavailable', async () => {
    await expect(
      openAppDatabase(async () => {
        throw new Error('disk I/O error');
      }),
    ).rejects.toMatchObject({ code: 'unavailable' });
  });

  it('closes the connection when preparing it fails', async () => {
    const connection = openNodeConnection({ failWhen: (sql) => sql.includes('PRAGMA journal') });
    const close = jest.spyOn(connection, 'close');
    await expect(openAppDatabase(async () => connection)).rejects.toMatchObject({
      code: 'unavailable',
    });
    expect(close).toHaveBeenCalled();
  });

  it('closes the connection and reports a failed migration', async () => {
    const connection = openNodeConnection({
      failWhen: (sql) => sql.includes('CREATE TABLE app_settings'),
    });
    const close = jest.spyOn(connection, 'close');
    await expect(openAppDatabase(async () => connection)).rejects.toMatchObject({
      code: 'migration-failed',
    });
    expect(close).toHaveBeenCalled();
  });

  it('reports an unreadable schema version', async () => {
    const connection = openNodeConnection();
    jest.spyOn(connection, 'getFirst').mockResolvedValue({ user_version: 'x' });
    await expect(migrate(createSqlDatabase(connection))).rejects.toMatchObject({
      code: 'invalid-data',
    });
  });
});

describe('transactions', () => {
  it('commits all writes together', async () => {
    const db = createSqlDatabase(openNodeConnection());
    await db.exec('CREATE TABLE t (x INTEGER)');
    const value = await db.transaction(async (tx) => {
      await tx.run('INSERT INTO t VALUES (1)');
      await tx.run('INSERT INTO t VALUES (2)');
      return 'done';
    });
    expect(value).toBe('done');
    expect(await db.getAll('SELECT x FROM t ORDER BY x')).toEqual([{ x: 1 }, { x: 2 }]);
  });

  it('rolls back every write when the work fails', async () => {
    const db = createSqlDatabase(openNodeConnection());
    await db.exec('CREATE TABLE t (x INTEGER)');
    await expect(
      db.transaction(async (tx) => {
        await tx.run('INSERT INTO t VALUES (1)');
        throw new Error('stop');
      }),
    ).rejects.toThrow('stop');
    expect(await db.getAll('SELECT x FROM t')).toEqual([]);
  });

  it('does not interleave other statements with an open transaction', async () => {
    const db = createSqlDatabase(openNodeConnection());
    await db.exec('CREATE TABLE t (x INTEGER)');
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const tx = db.transaction(async (executor) => {
      await executor.run('INSERT INTO t VALUES (1)');
      await gate;
      throw new Error('rollback');
    });
    const outside = db.run('INSERT INTO t VALUES (2)');
    release();
    await expect(tx).rejects.toThrow('rollback');
    await outside;
    // The outside write ran after the rollback, so only it remains.
    expect(await db.getAll('SELECT x FROM t')).toEqual([{ x: 2 }]);
  });

  it('keeps working after a failed statement', async () => {
    const db = createSqlDatabase(openNodeConnection());
    await expect(db.exec('NOT SQL')).rejects.toThrow();
    await expect(db.getFirst('SELECT 1 AS one')).resolves.toEqual({ one: 1 });
  });

  it('rejects operations after close', async () => {
    const db = createSqlDatabase(openNodeConnection());
    await db.close();
    await expect(db.getFirst('SELECT 1')).rejects.toMatchObject({ code: 'unavailable' });
  });

  it('reports the original error when the rollback itself fails', async () => {
    const connection = openNodeConnection({ failWhen: (sql) => sql === 'ROLLBACK' });
    const db = createSqlDatabase(connection);
    await expect(
      db.transaction(async () => {
        throw new Error('original');
      }),
    ).rejects.toThrow('original');
  });
});

describe('storage errors', () => {
  it('wraps unknown errors and keeps storage errors', () => {
    const own = new StorageError('not-found', 'x');
    expect(toStorageError(own, 'query-failed')).toBe(own);
    const wrapped = toStorageError(new Error('SQLITE_FULL'), 'query-failed');
    expect(wrapped).toMatchObject({ code: 'query-failed', name: 'StorageError' });
    expect(wrapped.message).not.toContain('SQLITE');
  });
});
