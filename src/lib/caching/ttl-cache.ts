interface CacheEntry<T> {
  value: T;
  storedAtMs: number;
  expiresAtMs: number;
}

export class TtlCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly lkgStore = new Map<string, CacheEntry<T>>();

  getFresh(key: string, nowMs = Date.now()): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (nowMs > entry.expiresAtMs) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  getLastKnownGood(key: string): { value: T; ageMinutes: number } | null {
    const entry = this.lkgStore.get(key);
    if (!entry) return null;
    const ageMinutes = Math.max(0, Math.round((Date.now() - entry.storedAtMs) / 60000));
    return { value: entry.value, ageMinutes };
  }

  set(key: string, value: T, ttlMs: number, nowMs = Date.now()): void {
    const entry: CacheEntry<T> = {
      value,
      storedAtMs: nowMs,
      expiresAtMs: nowMs + ttlMs,
    };
    this.store.set(key, entry);
    this.lkgStore.set(key, entry);
  }

  clear(): void {
    this.store.clear();
    this.lkgStore.clear();
  }
}
