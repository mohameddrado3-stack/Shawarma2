export class SafeStorage {
  constructor(private readonly backend: Storage | null = SafeStorage.getBackend()) {}

  private static getBackend(): Storage | null {
    try {
      return typeof globalThis.localStorage === 'undefined' ? null : globalThis.localStorage;
    } catch {
      return null;
    }
  }

  get<T>(key: string, fallback: T): T {
    if (!this.backend) return fallback;
    const primaryKey = this.key(key);
    const backupKey = this.backupKey(key);

    try {
      const primary = this.backend.getItem(primaryKey);
      if (primary !== null) {
        try {
          return JSON.parse(primary) as T;
        } catch {
          // A damaged primary value should not hide a recoverable backup.
        }
      }

      const backup = this.backend.getItem(backupKey);
      if (backup === null) return fallback;
      try {
        const recovered = JSON.parse(backup) as T;
        try {
          this.backend.setItem(primaryKey, backup);
        } catch {
          // Recovery remains usable for this read even if storage is full.
        }
        return recovered;
      } catch {
        return fallback;
      }
    } catch {
      return fallback;
    }
  }

  set<T>(key: string, value: T): boolean {
    if (!this.backend) return false;
    const primaryKey = this.key(key);
    const backupKey = this.backupKey(key);

    try {
      const serialized = JSON.stringify(value);
      if (typeof serialized !== 'string') return false;

      const previous = this.backend.getItem(primaryKey);
      if (previous !== null) {
        try {
          JSON.parse(previous);
          this.backend.setItem(backupKey, previous);
        } catch {
          // Never replace a known-good backup with a corrupt primary value.
        }
      }

      this.backend.setItem(primaryKey, serialized);
      return true;
    } catch {
      return false;
    }
  }

  remove(key: string): void {
    try {
      this.backend?.removeItem(this.key(key));
      this.backend?.removeItem(this.backupKey(key));
    } catch {
      // Storage may be full or disabled.
    }
  }

  private key(key: string): string {
    return `shawarma:v1:${key}`;
  }

  private backupKey(key: string): string {
    return `shawarma:v1:backup:${key}`;
  }
}

export const storage = new SafeStorage();
