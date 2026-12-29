import { describe, expect, it } from 'vitest';
import { SafeStorage } from '../../src/core/storage';

function createMemoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    clear: () => values.clear(),
    getItem: (key: string) => values.get(key) ?? null,
    key: (index: number) => [...values.keys()][index] ?? null,
    removeItem: (key: string) => { values.delete(key); },
    setItem: (key: string, value: string) => { values.set(key, String(value)); }
  } as Storage;
}

describe('SafeStorage', () => {
  it('stores and reads structured values using a namespaced key', () => {
    const backend = createMemoryStorage();
    const store = new SafeStorage(backend);
    expect(store.set('settings', { music: 0.4 })).toBe(true);
    expect(store.get('settings', { music: 1 })).toEqual({ music: 0.4 });
    expect(backend.getItem('shawarma:v1:settings')).not.toBeNull();
  });

  it('recovers a damaged primary value from the previous valid snapshot', () => {
    const backend = createMemoryStorage();
    const store = new SafeStorage(backend);
    expect(store.set('progress', { stage: 2 })).toBe(true);
    expect(store.set('progress', { stage: 3 })).toBe(true);
    backend.setItem('shawarma:v1:progress', '{bad json');

    expect(store.get('progress', { stage: 1 })).toEqual({ stage: 2 });
    expect(backend.getItem('shawarma:v1:progress')).toBe('{"stage":2}');
  });

  it('returns the fallback when both primary and backup are damaged', () => {
    const backend = createMemoryStorage();
    backend.setItem('shawarma:v1:progress', '{bad primary');
    backend.setItem('shawarma:v1:backup:progress', '{bad backup');
    const store = new SafeStorage(backend);
    expect(store.get('progress', { stage: 1 })).toEqual({ stage: 1 });
  });

  it('does not overwrite a valid backup with a corrupt primary value', () => {
    const backend = createMemoryStorage();
    const store = new SafeStorage(backend);
    store.set('profile', { name: 'old' });
    store.set('profile', { name: 'current' });
    backend.setItem('shawarma:v1:profile', 'not-json');
    expect(store.set('profile', { name: 'new' })).toBe(true);
    expect(backend.getItem('shawarma:v1:backup:profile')).toBe('{"name":"old"}');
    expect(store.get('profile', { name: 'fallback' })).toEqual({ name: 'new' });
  });

  it('removes the primary and backup copies together', () => {
    const backend = createMemoryStorage();
    const store = new SafeStorage(backend);
    store.set('theme', 'midnight');
    store.set('theme', 'rose');
    store.remove('theme');
    expect(store.get('theme', 'default')).toBe('default');
    expect(backend.getItem('shawarma:v1:backup:theme')).toBeNull();
  });

  it('returns a fallback when no backend is available', () => {
    const store = new SafeStorage(null);
    expect(store.set('progress', { stage: 2 })).toBe(false);
    expect(store.get('progress', { stage: 1 })).toEqual({ stage: 1 });
  });
});
