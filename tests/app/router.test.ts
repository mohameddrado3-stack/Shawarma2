import { AppLifecycle, type AppLifecycleEvent } from '../../src/app/lifecycle';
import { describe, expect, it, vi } from 'vitest';
import { Router } from '../../src/app/router';

describe('Router', () => {
  it('starts at the home route', () => {
    const router = new Router();
    expect(router.getRoute()).toEqual({ name: 'home' });
  });

  it('notifies subscribers of the initial home route during app initialization', () => {
    const router = new Router();
    const listener = vi.fn();
    router.subscribe(listener);

    router.initialize();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({ name: 'home' });
    expect(router.getRoute()).toEqual({ name: 'home' });
  });

  it('notifies subscribers with complete game and stage parameters', () => {
    const router = new Router();
    const listener = vi.fn();
    router.subscribe(listener);

    router.navigate({ name: 'game', gameId: 'memory-garden', stage: 19, mode: 'timed' });

    expect(router.getRoute()).toEqual({
      name: 'game',
      gameId: 'memory-garden',
      stage: 19,
      mode: 'timed'
    });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(router.getRoute());
  });

  it('stops notifying a listener after unsubscribe', () => {
    const router = new Router();
    const listener = vi.fn();
    const unsubscribe = router.subscribe(listener);

    router.navigate({ name: 'settings' });
    unsubscribe();
    router.home();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(router.getRoute()).toEqual({ name: 'home' });
  });

  it('keeps a back stack for game stages and settings', () => {
    const router = new Router();
    router.navigate({ name: 'game', gameId: 'memory-garden' });
    router.navigate({ name: 'stages', gameId: 'memory-garden' });
    router.navigate({ name: 'game', gameId: 'memory-garden', stage: 12 });

    expect(router.canGoBack()).toBe(true);
    expect(router.back()).toBe(true);
    expect(router.getRoute()).toEqual({ name: 'stages', gameId: 'memory-garden' });
    expect(router.back()).toBe(true);
    expect(router.getRoute()).toEqual({ name: 'game', gameId: 'memory-garden' });
    expect(router.back()).toBe(true);
    expect(router.getRoute()).toEqual({ name: 'home' });
    expect(router.back()).toBe(false);
  });

  it('does not add duplicate consecutive routes to the back stack', () => {
    const router = new Router();
    router.navigate({ name: 'settings' });
    router.navigate({ name: 'settings' });
    expect(router.back()).toBe(true);
    expect(router.getRoute()).toEqual({ name: 'home' });
    expect(router.back()).toBe(false);
  });

  it('clears navigation history when returning directly home', () => {
    const router = new Router();
    router.navigate({ name: 'game', gameId: 'memory-garden', stage: 3, mode: 'timed' });
    router.home();
    expect(router.getRoute()).toEqual({ name: 'home' });
    expect(router.canGoBack()).toBe(false);
    expect(router.back()).toBe(false);
  });

  it('replaces a paginated stages route without growing the back stack', () => {
    const router = new Router();
    router.navigate({ name: 'stages', gameId: 'memory-garden', mode: 'normal', page: 0 });
    router.replace({ name: 'stages', gameId: 'memory-garden', mode: 'normal', page: 1 });
    expect(router.getRoute()).toEqual({
      name: 'stages',
      gameId: 'memory-garden',
      mode: 'normal',
      page: 1
    });
    expect(router.back()).toBe(true);
    expect(router.getRoute()).toEqual({ name: 'home' });
    expect(router.back()).toBe(false);
  });

  it('resets all route parameters when returning home', () => {
    const router = new Router();
    router.navigate({ name: 'game', gameId: 'memory-garden', stage: 20 });
    router.home();

    expect(router.getRoute()).toEqual({ name: 'home' });
  });
});


describe('AppLifecycle native state bridge', () => {
  it('dispatches pause and resume transitions once per native state change', () => {
    const appLifecycle = new AppLifecycle();
    const events: AppLifecycleEvent[] = [];
    appLifecycle.subscribe(event => events.push(event));

    appLifecycle.syncNativeState(false);
    appLifecycle.syncNativeState(true);
    appLifecycle.syncNativeState(true);
    appLifecycle.syncNativeState(false);
    appLifecycle.syncNativeState(false);

    expect(events).toEqual(['active', 'resume', 'inactive', 'pause']);
  });
});
