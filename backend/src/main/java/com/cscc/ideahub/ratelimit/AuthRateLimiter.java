package com.cscc.ideahub.ratelimit;

import java.time.Clock;
import java.time.Duration;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * In-memory rate limits for authentication endpoints.
 * Login failures are tracked per (client IP, lowercased identifier).
 */
@Component
public class AuthRateLimiter {

    static final int LOGIN_FAILURE_LIMIT = 5;
    static final Duration LOGIN_FAILURE_WINDOW = Duration.ofMinutes(15);
    static final int LOGIN_REQUEST_LIMIT = 30;
    static final Duration LOGIN_REQUEST_WINDOW = Duration.ofMinutes(15);
    static final int REGISTER_LIMIT = 5;
    static final Duration REGISTER_WINDOW = Duration.ofHours(1);

    private final ExpiringCounterStore<RateLimitKey> store;

    @Autowired
    public AuthRateLimiter(Clock clock) {
        this(clock, ExpiringCounterStore.DEFAULT_MAX_ENTRIES);
    }

    AuthRateLimiter(Clock clock, int maxEntries) {
        this.store = new ExpiringCounterStore<>(clock, maxEntries);
    }

    public void checkLoginRequest(String clientIp) {
        Increment increment = increment(new LoginRequestKey(clientIp), LOGIN_REQUEST_WINDOW);
        if (increment.count() > LOGIN_REQUEST_LIMIT) {
            throw new RateLimitExceededException(increment.retryAfterSeconds());
        }
    }

    public void recordLoginFailure(String clientIp, String identifier) {
        Increment increment = increment(loginFailureKey(clientIp, identifier), LOGIN_FAILURE_WINDOW);
        if (increment.count() > LOGIN_FAILURE_LIMIT) {
            throw new RateLimitExceededException(increment.retryAfterSeconds());
        }
    }

    public void loginSucceeded(String clientIp, String identifier) {
        store.remove(loginFailureKey(clientIp, identifier));
    }

    public void checkRegisterRequest(String clientIp) {
        Increment increment = increment(new RegisterKey(clientIp), REGISTER_WINDOW);
        if (increment.count() > REGISTER_LIMIT) {
            throw new RateLimitExceededException(increment.retryAfterSeconds());
        }
    }

    @Scheduled(fixedDelayString = "${app.rate-limit.eviction-interval-ms:60000}")
    public void evictExpired() {
        store.evictExpired();
    }

    public void clearAll() {
        store.clear();
    }

    int trackedEntries() {
        return store.size();
    }

    private Increment increment(RateLimitKey key, Duration window) {
        ExpiringCounterStore.Increment increment = store.increment(key, window);
        return new Increment(increment.count(), increment.retryAfterSeconds());
    }

    private static LoginFailureKey loginFailureKey(String clientIp, String identifier) {
        String normalized = identifier == null ? "" : identifier.trim().toLowerCase(Locale.ROOT);
        return new LoginFailureKey(clientIp, normalized);
    }

    private sealed interface RateLimitKey permits LoginFailureKey, LoginRequestKey, RegisterKey {
    }

    private record LoginFailureKey(String clientIp, String identifier) implements RateLimitKey {
    }

    private record LoginRequestKey(String clientIp) implements RateLimitKey {
    }

    private record RegisterKey(String clientIp) implements RateLimitKey {
    }

    private record Increment(long count, long retryAfterSeconds) {
    }
}
