// Process-local, bounded in-memory limiter. NOT shared between instances; resets on restart.
// Production abuse protection still requires platform WAF / shared rate limiting / monitoring.
export function createRateLimiter({ windowMs, max, maxEntries = 10000 }) {
  if (!Number.isInteger(windowMs) || windowMs < 100 || windowMs > 24 * 60 * 60 * 1000) {
    throw new Error('INVALID_CONFIG:RATE_LIMIT_WINDOW_MS');
  }
  if (!Number.isInteger(max) || max < 1 || max > 100000) {
    throw new Error('INVALID_CONFIG:RATE_LIMIT_MAX');
  }
  if (!Number.isInteger(maxEntries) || maxEntries < 1 || maxEntries > 1000000) {
    throw new Error('INVALID_CONFIG:RATE_LIMIT_MAX_ENTRIES');
  }

  const hits = new Map();

  function pruneExpired(now) {
    let removed = 0;
    for (const [key, item] of hits) {
      if (item.resetAt <= now) { hits.delete(key); removed += 1; }
    }
    return removed;
  }

  function evictOldestActive() {
    let oldestKey = null;
    let oldestSeen = Infinity;
    for (const [key, item] of hits) {
      if (item.lastSeenAt < oldestSeen) {
        oldestSeen = item.lastSeenAt;
        oldestKey = key;
      }
    }
    if (oldestKey !== null) hits.delete(oldestKey);
  }

  return {
    check(key, now = Date.now()) {
      const k = String(key);
      const item = hits.get(k);
      if (item && item.resetAt > now) {
        if (item.count >= max) {
          return { allowed: false, remaining: 0, resetAt: item.resetAt };
        }
        item.count += 1;
        item.lastSeenAt = now;
        return { allowed: true, remaining: max - item.count, resetAt: item.resetAt };
      }
      // Expired or unknown key: remove stale entry and bound memory before inserting.
      if (item) hits.delete(k);
      if (hits.size >= maxEntries) {
        pruneExpired(now);
      }
      if (hits.size >= maxEntries) {
        evictOldestActive();
      }
      const next = { count: 1, resetAt: now + windowMs, lastSeenAt: now };
      hits.set(k, next);
      return { allowed: true, remaining: max - 1, resetAt: next.resetAt };
    },
    prune(now = Date.now()) {
      return pruneExpired(now);
    },
    get size() {
      return hits.size;
    },
    _hits: hits,
  };
}
