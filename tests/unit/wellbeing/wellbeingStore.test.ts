import { createWellbeingStore } from '@/features/wellbeing/state/wellbeingStore';

import { createTestDeps } from '../../support/wellbeingDeps';

const morning = { enabled: true, weekdayMask: 0b1, startMinute: 420, endMinute: 540 };

async function readyStore(deps = createTestDeps()) {
  const store = createWellbeingStore(deps);
  await store.getState().load();
  expect(store.getState().status).toBe('ready');
  return { store, deps };
}

describe('well-being store', () => {
  it('loads defaults and a zero-filled seven-day history ending today', async () => {
    const { store } = await readyStore();
    const state = store.getState();
    expect(state.dailyLimit).toEqual({ enabled: false, minutes: 60 });
    expect(state.windows).toEqual([]);
    expect(state.usageDate).toBe('2026-12-07');
    expect(state.recentUsage.map((day) => day.localDate)).toEqual([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
    ]);
    expect(state.recentUsage.every((day) => day.usedMs === 0)).toBe(true);
  });

  it('reads persisted usage, not synthetic values', async () => {
    const deps = createTestDeps();
    const store = createWellbeingStore(deps);
    await store.getState().load();
    await deps.db().run("INSERT INTO daily_usage VALUES ('2026-12-07', 90000), ('2026-12-03', 5)");
    await store.getState().refreshUsage();
    const byDate = Object.fromEntries(
      store.getState().recentUsage.map((d) => [d.localDate, d.usedMs]),
    );
    expect(byDate).toMatchObject({ '2026-12-07': 90000, '2026-12-03': 5, '2026-12-05': 0 });
  });

  it('writes settings and schedules to storage before showing them', async () => {
    const { store, deps } = await readyStore();
    await expect(store.getState().saveDailyLimit({ enabled: true, minutes: 30 })).resolves.toEqual({
      ok: true,
    });
    expect(store.getState().dailyLimit).toEqual({ enabled: true, minutes: 30 });
    expect(await deps.db().getFirst('SELECT daily_limit_minutes AS m FROM app_settings')).toEqual({
      m: 30,
    });

    await store.getState().createWindow(morning);
    const [created] = store.getState().windows;
    expect(created).toMatchObject(morning);
    if (created === undefined) {
      throw new Error('expected a window');
    }
    await store.getState().updateWindow(created.id, { ...morning, endMinute: 600 });
    await store.getState().setWindowEnabled(created.id, false);
    expect(store.getState().windows).toEqual([
      { ...morning, id: created.id, endMinute: 600, enabled: false },
    ]);
    await store.getState().deleteWindow(created.id);
    expect(store.getState().windows).toEqual([]);
  });

  it('keeps the shown values when a write fails', async () => {
    const { store } = await readyStore();
    await expect(store.getState().saveDailyLimit({ enabled: true, minutes: 0 })).resolves.toEqual({
      ok: false,
      code: 'invalid-input',
    });
    expect(store.getState().dailyLimit).toEqual({ enabled: false, minutes: 60 });
    await expect(store.getState().deleteWindow(42)).resolves.toEqual({
      ok: false,
      code: 'not-found',
    });
  });

  it('clears usage data and shows the empty history', async () => {
    const { store, deps } = await readyStore();
    await deps.db().run("INSERT INTO daily_usage VALUES ('2026-12-07', 1000)");
    await store.getState().refreshUsage();
    await expect(store.getState().clearUsage()).resolves.toEqual({ ok: true });
    expect(store.getState().recentUsage.every((day) => day.usedMs === 0)).toBe(true);
    expect(await deps.db().getAll('SELECT * FROM daily_usage')).toEqual([]);
  });

  it('moves the history window after local midnight', async () => {
    const { store, deps } = await readyStore();
    deps.setNow(Date.parse('2026-12-08T00:00:01+09:00'));
    await store.getState().refreshUsage();
    expect(store.getState().usageDate).toBe('2026-12-08');
    expect(store.getState().recentUsage.at(-1)?.localDate).toBe('2026-12-08');
  });

  it('reports an open failure and recovers on retry', async () => {
    const deps = createTestDeps();
    deps.failOpen(true);
    const store = createWellbeingStore(deps);
    await store.getState().load();
    expect(store.getState()).toMatchObject({ status: 'error', errorCode: 'unavailable' });
    await expect(store.getState().saveDailyLimit({ enabled: true, minutes: 5 })).resolves.toEqual({
      ok: false,
      code: 'unavailable',
    });
    deps.failOpen(false);
    await store.getState().load();
    expect(store.getState().status).toBe('ready');
  });

  it('reports damaged data with its code', async () => {
    const { store, deps } = await readyStore();
    await deps.db().run('DELETE FROM app_settings');
    await store.getState().load();
    expect(store.getState()).toMatchObject({ status: 'error', errorCode: 'invalid-data' });
  });

  it('resets storage: closes, deletes and opens an empty database', async () => {
    const { store, deps } = await readyStore();
    await store.getState().saveDailyLimit({ enabled: true, minutes: 5 });
    await expect(store.getState().resetStorage()).resolves.toEqual({ ok: true });
    expect(deps.deleteCount()).toBe(1);
    expect(store.getState().dailyLimit).toEqual({ enabled: false, minutes: 60 });
  });

  it('reports a failed reset', async () => {
    const deps = createTestDeps();
    const store = createWellbeingStore({
      ...deps,
      deleteStorage: async () => {
        throw new Error('locked');
      },
    });
    await store.getState().load();
    await expect(store.getState().resetStorage()).resolves.toEqual({
      ok: false,
      code: 'unavailable',
    });
    expect(store.getState().status).toBe('error');
  });

  it('reports a reset whose reopen fails', async () => {
    const { store, deps } = await readyStore();
    deps.failOpen(true);
    await expect(store.getState().resetStorage()).resolves.toEqual({
      ok: false,
      code: 'unavailable',
    });
  });

  it('ignores the result of a load that a newer load replaced', async () => {
    const deps = createTestDeps();
    let releaseFirst: () => void = () => undefined;
    let calls = 0;
    const store = createWellbeingStore({
      ...deps,
      open: async () => {
        calls += 1;
        if (calls === 1) {
          await new Promise<void>((resolve) => {
            releaseFirst = resolve;
          });
          throw new Error('stale failure');
        }
        return deps.open();
      },
    });
    const first = store.getState().load();
    await store.getState().load();
    releaseFirst();
    await first;
    expect(store.getState().status).toBe('ready');
  });
});
