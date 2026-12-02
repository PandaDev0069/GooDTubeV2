import { asRow, integerColumn, nullableIntegerColumn, textColumn } from '@/storage/rows';
import type { SqlDatabase } from '@/storage/sqlDatabase';
import { StorageError, toStorageError } from '@/storage/storageError';

import { parseLocalDate } from '../domain/localDate';
import type { DailyUsage, UsageAllocation } from '../domain/usage';

/** One checkpoint of a foreground usage session (written by the M5 tracker). */
export interface UsageCheckpoint {
  readonly sessionId: number;
  /**
   * Increases with every checkpoint of a session. A checkpoint whose sequence is not above the
   * last stored one was already applied (a retried write) and is ignored, so time is never
   * counted twice.
   */
  readonly sequence: number;
  /** Epoch ms of the checkpoint (wall clock). */
  readonly checkpointAt: number;
  /** Elapsed time since the previous checkpoint, already split at local midnights. */
  readonly allocations: readonly UsageAllocation[];
}

export type CheckpointResult = 'applied' | 'duplicate';

export interface UsageRepository {
  /** Stored totals for dates in `[fromDate, toDate]` (`YYYY-MM-DD`), oldest first. */
  getDailyUsage(fromDate: string, toDate: string): Promise<DailyUsage[]>;
  /** Opens a session and returns its ID. */
  startSession(startedAt: number): Promise<number>;
  /** Adds a checkpoint to the daily totals and the session in one transaction. */
  recordCheckpoint(checkpoint: UsageCheckpoint): Promise<CheckpointResult>;
  endSession(sessionId: number, endedAt: number): Promise<void>;
  /**
   * Closes sessions left open by a process that ended without closing them, at their last
   * checkpoint: time after it was never saved and is not invented. Returns how many were closed.
   */
  closeInterruptedSessions(): Promise<number>;
  /** Deletes closed sessions that ended before `endedBefore`; daily totals are kept. */
  pruneSessions(endedBefore: number): Promise<number>;
  /** Deletes all usage totals and sessions together. */
  clearUsage(): Promise<void>;
}

function isTimestamp(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

function assertAllocations(allocations: readonly UsageAllocation[]): void {
  for (const allocation of allocations) {
    if (parseLocalDate(allocation.localDate) === null || !isTimestamp(allocation.ms)) {
      throw new StorageError('invalid-input', 'A usage allocation is invalid.');
    }
  }
}

function parseUsageRow(value: unknown): DailyUsage {
  const row = asRow(value);
  const usage = { localDate: textColumn(row, 'local_date'), usedMs: integerColumn(row, 'used_ms') };
  if (parseLocalDate(usage.localDate) === null || usage.usedMs < 0) {
    throw new StorageError('invalid-data', 'A stored usage total is invalid.');
  }
  return usage;
}

export function createUsageRepository(db: SqlDatabase): UsageRepository {
  const guarded = async <T>(work: () => Promise<T>): Promise<T> => {
    try {
      return await work();
    } catch (error) {
      throw toStorageError(error, 'query-failed');
    }
  };

  return {
    async getDailyUsage(fromDate, toDate) {
      if (parseLocalDate(fromDate) === null || parseLocalDate(toDate) === null) {
        throw new StorageError('invalid-input', 'The date range is invalid.');
      }
      return guarded(async () => {
        const rows = await db.getAll(
          `SELECT local_date, used_ms FROM daily_usage
           WHERE local_date BETWEEN ? AND ? ORDER BY local_date`,
          [fromDate, toDate],
        );
        return rows.map(parseUsageRow);
      });
    },

    async startSession(startedAt) {
      if (!isTimestamp(startedAt)) {
        throw new StorageError('invalid-input', 'The session start is invalid.');
      }
      return guarded(async () => {
        const result = await db.run(
          'INSERT INTO usage_sessions (started_at, last_checkpoint_at) VALUES (?, ?)',
          [startedAt, startedAt],
        );
        return result.lastInsertRowId;
      });
    },

    async recordCheckpoint(checkpoint) {
      const { sessionId, sequence, checkpointAt, allocations } = checkpoint;
      if (
        !Number.isSafeInteger(sessionId) ||
        !Number.isSafeInteger(sequence) ||
        sequence < 1 ||
        !isTimestamp(checkpointAt)
      ) {
        throw new StorageError('invalid-input', 'The usage checkpoint is invalid.');
      }
      assertAllocations(allocations);
      return guarded(() =>
        db.transaction(async (tx) => {
          const found = await tx.getFirst(
            `SELECT started_at, ended_at, last_sequence FROM usage_sessions WHERE id = ?`,
            [sessionId],
          );
          if (found === null) {
            throw new StorageError('not-found', 'The usage session does not exist.');
          }
          const session = asRow(found);
          if (nullableIntegerColumn(session, 'ended_at') !== null) {
            throw new StorageError('invalid-input', 'The usage session has already ended.');
          }
          if (sequence <= integerColumn(session, 'last_sequence')) {
            return 'duplicate';
          }
          if (checkpointAt < integerColumn(session, 'started_at')) {
            throw new StorageError('invalid-input', 'The checkpoint is before the session start.');
          }
          let total = 0;
          for (const { localDate, ms } of allocations) {
            total += ms;
            await tx.run(
              `INSERT INTO daily_usage (local_date, used_ms) VALUES (?, ?)
               ON CONFLICT (local_date) DO UPDATE SET used_ms = used_ms + excluded.used_ms`,
              [localDate, ms],
            );
          }
          await tx.run(
            `UPDATE usage_sessions
             SET counted_ms = counted_ms + ?, last_sequence = ?,
                 last_checkpoint_at = MAX(last_checkpoint_at, ?)
             WHERE id = ?`,
            [total, sequence, checkpointAt, sessionId],
          );
          return 'applied';
        }),
      );
    },

    async endSession(sessionId, endedAt) {
      if (!Number.isSafeInteger(sessionId) || !isTimestamp(endedAt)) {
        throw new StorageError('invalid-input', 'The session end is invalid.');
      }
      return guarded(async () => {
        // An end before the last checkpoint (clock set back) is clamped to the checkpoint.
        const result = await db.run(
          `UPDATE usage_sessions SET ended_at = MAX(?, last_checkpoint_at)
           WHERE id = ? AND ended_at IS NULL`,
          [endedAt, sessionId],
        );
        if (result.changes === 0) {
          throw new StorageError('not-found', 'No open usage session has this ID.');
        }
      });
    },

    closeInterruptedSessions: () =>
      guarded(async () => {
        const result = await db.run(
          'UPDATE usage_sessions SET ended_at = last_checkpoint_at WHERE ended_at IS NULL',
        );
        return result.changes;
      }),

    async pruneSessions(endedBefore) {
      if (!isTimestamp(endedBefore)) {
        throw new StorageError('invalid-input', 'The prune time is invalid.');
      }
      return guarded(async () => {
        const result = await db.run(
          'DELETE FROM usage_sessions WHERE ended_at IS NOT NULL AND ended_at < ?',
          [endedBefore],
        );
        return result.changes;
      });
    },

    clearUsage: () =>
      guarded(() =>
        db.transaction(async (tx) => {
          await tx.run('DELETE FROM daily_usage');
          await tx.run('DELETE FROM usage_sessions');
        }),
      ),
  };
}
