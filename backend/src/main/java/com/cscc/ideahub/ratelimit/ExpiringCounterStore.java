package com.cscc.ideahub.ratelimit;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Thread-safe, bounded map of fixed-window counters.
 * Expired entries are removed on access, on eviction and on the scheduled sweep.
 */
final class ExpiringCounterStore<K> {

    static final int DEFAULT_MAX_ENTRIES = 10_000;

    private final Clock clock;
    private final int maxEntries;
    private final Map<K, Counter> counters = new LinkedHashMap<>();

    ExpiringCounterStore(Clock clock, int maxEntries) {
        if (maxEntries < 1) {
            throw new IllegalArgumentException("maxEntries must be positive");
        }
        this.clock = clock;
        this.maxEntries = maxEntries;
    }

    synchronized Increment increment(K key, Duration window) {
        Instant now = clock.instant();
        Counter existing = counters.get(key);
        if (existing == null || !existing.expiresAt().isAfter(now)) {
            if (existing != null) {
                counters.remove(key);
            }
            makeRoom(now);
            Counter created = new Counter(1, now.plus(window));
            counters.put(key, created);
            return new Increment(created.count(), retryAfterSeconds(now, created.expiresAt()));
        }

        Counter updated = new Counter(existing.count() + 1, existing.expiresAt());
        counters.put(key, updated);
        return new Increment(updated.count(), retryAfterSeconds(now, updated.expiresAt()));
    }

    synchronized void remove(K key) {
        counters.remove(key);
    }

    synchronized void clear() {
        counters.clear();
    }

    synchronized void evictExpired() {
        evictExpired(clock.instant());
    }

    synchronized int size() {
        return counters.size();
    }

    private void makeRoom(Instant now) {
        if (counters.size() < maxEntries) {
            return;
        }
        evictExpired(now);
        if (counters.size() < maxEntries) {
            return;
        }
        // Still full of active entries: drop the oldest insertion.
        Iterator<K> iterator = counters.keySet().iterator();
        if (iterator.hasNext()) {
            iterator.next();
            iterator.remove();
        }
    }

    private void evictExpired(Instant now) {
        counters.entrySet().removeIf(entry -> !entry.getValue().expiresAt().isAfter(now));
    }

    private static long retryAfterSeconds(Instant now, Instant expiresAt) {
        long millis = Math.max(1L, Duration.between(now, expiresAt).toMillis());
        return (millis + 999L) / 1000L;
    }

    record Counter(long count, Instant expiresAt) {
    }

    record Increment(long count, long retryAfterSeconds) {
    }
}
