import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import type { AccessState } from '@/features/wellbeing/policy/accessCoordinator';
import { createWellbeingRepositories } from '@/features/wellbeing/repositories';
import { createEngineSlot } from '@/features/wellbeing/state/engineSlot';
import {
  createWellbeingEngine,
  type WellbeingEngine,
} from '@/features/wellbeing/state/wellbeingEngine';
import type { WellbeingDeps } from '@/features/wellbeing/state/wellbeingStore';
import { openAppDatabase } from '@/storage/appDatabase';

import { settle } from '../../support/fakeTime';
import { openNodeConnection } from '../../support/nodeSqlite';
import { createTestDeps, type TestDeps } from '../../support/wellbeingDeps';

let dir: string;
let file: string;
let base: TestDeps;
let opened = 0;
let closed = 0;
let stops: (() => void)[] = [];
let engines: WellbeingEngine[] = [];

beforeEach(() => {
  dir = mkdtempSync(path.join(os.tmpdir(), 'goodtube-engine-'));
  file = path.join(dir, 'goodtube.db');
  base = createTestDeps({ now: Date.parse('2026-12-07T12:00:00+09:00') });
  opened = 0;
  closed = 0;
});

afterEach(async () => {
  for (const stop of stops.splice(0)) {
    stop();
  }
  await settle();
  // Release the database file before deleting it (stopping an engine keeps its storage open).
  for (const engine of engines.splice(0)) {
    await engine.store.getState().close();
  }
  rmSync(dir, { recursive: true, force: true });
});

/** Each `open()` opens its own connection to one database file, as on a device. */
function fileDeps(engineSlot = createEngineSlot()): WellbeingDeps {
  return {
    ...base,
    open: async () => {
      opened += 1;
      const db = await openAppDatabase(async () => openNodeConnection({ path: file }));
      return {
        repositories: createWellbeingRepositories(db),
        close: async () => {
          closed += 1;
          await db.close();
        },
      };
    },
    engineSlot,
  };
}

/** Starts an engine as an app root does, with the Watch browser mounted while access is granted. */
async function mountRoot(deps: WellbeingDeps): Promise<WellbeingEngine> {
  const engine = createWellbeingEngine(deps);
  engines.push(engine);
  engine.coordinator.setWatchFocused(true);
  const sync = (state: AccessState) =>
    engine.coordinator.setBrowserMounted(
      state.status === 'ready' && state.decision?.allowed === true,
    );
  stops.push(engine.coordinator.state.subscribe(sync));
  stops.push(engine.start());
  await settle();
  sync(engine.coordinator.state.getState());
  await settle();
  return engine;
}

function storedUsage(): number {
  const raw = new DatabaseSync(file);
  try {
    const row = raw
      .prepare("SELECT used_ms FROM daily_usage WHERE local_date = '2026-12-07'")
      .get() as { used_ms: number } | undefined;
    return row?.used_ms ?? 0;
  } finally {
    raw.close();
  }
}

describe('engine slot: Android activity relaunch (M6.1)', () => {
  it('lets a second app root take over: one engine counts, the old connection closes', async () => {
    const deps = fileDeps();
    const first = await mountRoot(deps);
    expect(first.tracker.isCounting()).toBe(true);
    await base.time.advance(3_000);

    // A configuration change relaunches the activity: a second root starts its own engine
    // before the first root is removed.
    const second = await mountRoot(deps);
    expect(first.tracker.isCounting()).toBe(false);
    expect(first.store.getState().repositories()).toBeNull();
    expect(opened).toBe(2);
    expect(closed).toBe(1);
    expect(second.tracker.isCounting()).toBe(true);

    await base.time.advance(5_000);
    // The first root is removed later; its stop does nothing more.
    stops[1]?.();
    await settle();
    expect(second.tracker.isCounting()).toBe(true);
    await second.tracker.flush();
    // 3 s by the first engine, then 5 s by the second: never both at once.
    expect(storedUsage()).toBe(8_000);
  });

  it('closes the old connection when the first root is removed before the second starts', async () => {
    const deps = fileDeps();
    const first = await mountRoot(deps);
    await base.time.advance(3_000);
    stops[1]?.(); // the first root is removed first (the order seen on the emulator)
    await settle();
    expect(first.tracker.isCounting()).toBe(false);
    expect(closed).toBe(0);

    const second = await mountRoot(deps);
    expect(closed).toBe(1);
    expect(opened).toBe(2);
    await base.time.advance(5_000);
    await second.tracker.flush();
    expect(storedUsage()).toBe(8_000);
  });

  it('keeps the storage of an engine started again after a stop (development refresh)', async () => {
    const deps = fileDeps();
    const engine = await mountRoot(deps);
    stops[1]?.();
    stops[1] = engine.start();
    await settle();
    expect(closed).toBe(0);
    expect(opened).toBe(1);
    expect(engine.store.getState().status).toBe('ready');
  });

  it('keeps independent engines when no slot is shared (tests, separate processes)', async () => {
    const first = await mountRoot(fileDeps());
    await mountRoot(fileDeps());
    expect(first.tracker.isCounting()).toBe(true);
    expect(closed).toBe(0);
  });
});
