import { isRecord } from './migrations';
import { StorageError } from './storageError';

/**
 * Typed access to rows returned as `unknown`. A missing or mistyped column means the file does not
 * match the schema, which is reported as `invalid-data` instead of being cast.
 */
export function asRow(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) {
    throw invalid();
  }
  return value;
}

export function integerColumn(row: Record<string, unknown>, column: string): number {
  const value = row[column];
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    throw invalid();
  }
  return value;
}

export function nullableIntegerColumn(row: Record<string, unknown>, column: string): number | null {
  return row[column] === null ? null : integerColumn(row, column);
}

export function booleanColumn(row: Record<string, unknown>, column: string): boolean {
  const value = integerColumn(row, column);
  if (value !== 0 && value !== 1) {
    throw invalid();
  }
  return value === 1;
}

export function textColumn(row: Record<string, unknown>, column: string): string {
  const value = row[column];
  if (typeof value !== 'string') {
    throw invalid();
  }
  return value;
}

function invalid(): StorageError {
  return new StorageError('invalid-data', 'Stored data has an unexpected format.');
}
