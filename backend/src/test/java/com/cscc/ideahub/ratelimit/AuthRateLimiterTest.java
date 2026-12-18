package com.cscc.ideahub.ratelimit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class AuthRateLimiterTest {

    private static final String IP = "203.0.113.10";
    private static final String OTHER_IP = "203.0.113.11";
    private static final String IDENTIFIER = "alice";

    @Test
    void sixthFailedLoginIsLimitedWithRetryAfter() {
        MutableClock clock = new MutableClock(Instant.parse("2026-01-01T00:00:00Z"));
        AuthRateLimiter limiter = new AuthRateLimiter(clock);

        for (int attempt = 0; attempt < 5; attempt++) {
            assertThatCode(() -> limiter.recordLoginFailure(IP, IDENTIFIER)).doesNotThrowAnyException();
        }

        assertThatThrownBy(() -> limiter.recordLoginFailure(IP, IDENTIFIER))
                .isInstanceOfSatisfying(RateLimitExceededException.class,
                        ex -> assertThat(ex.retryAfterSeconds()).isEqualTo(900));

        clock.advance(Duration.ofMinutes(10));
        assertThatThrownBy(() -> limiter.recordLoginFailure(IP, IDENTIFIER))
                .isInstanceOfSatisfying(RateLimitExceededException.class,
                        ex -> assertThat(ex.retryAfterSeconds()).isEqualTo(300));
    }

    @Test
    void successfulLoginClearsTheFailureCounter() {
        MutableClock clock = new MutableClock(Instant.parse("2026-01-01T00:00:00Z"));
        AuthRateLimiter limiter = new AuthRateLimiter(clock);

        for (int attempt = 0; attempt < 5; attempt++) {
            limiter.recordLoginFailure(IP, "Alice");
        }
        limiter.loginSucceeded(IP, "alice");

        for (int attempt = 0; attempt < 5; attempt++) {
            assertThatCode(() -> limiter.recordLoginFailure(IP, "ALICE")).doesNotThrowAnyException();
        }
        assertThatThrownBy(() -> limiter.recordLoginFailure(IP, "alice"))
                .isInstanceOf(RateLimitExceededException.class);
    }

    @Test
    void failedLoginWindowExpires() {
        MutableClock clock = new MutableClock(Instant.parse("2026-01-01T00:00:00Z"));
        AuthRateLimiter limiter = new AuthRateLimiter(clock);

        for (int attempt = 0; attempt < 5; attempt++) {
            limiter.recordLoginFailure(IP, IDENTIFIER);
        }
        assertThatThrownBy(() -> limiter.recordLoginFailure(IP, IDENTIFIER))
                .isInstanceOf(RateLimitExceededException.class);

        clock.advance(Duration.ofMinutes(15));
        for (int attempt = 0; attempt < 5; attempt++) {
            assertThatCode(() -> limiter.recordLoginFailure(IP, IDENTIFIER)).doesNotThrowAnyException();
        }
    }

    @Test
    void failedLoginCountersAreIndependentPerIpAndIdentifier() {
        MutableClock clock = new MutableClock(Instant.parse("2026-01-01T00:00:00Z"));
        AuthRateLimiter limiter = new AuthRateLimiter(clock);

        for (int attempt = 0; attempt < 5; attempt++) {
            limiter.recordLoginFailure(IP, IDENTIFIER);
        }

        for (int attempt = 0; attempt < 5; attempt++) {
            assertThatCode(() -> limiter.recordLoginFailure(OTHER_IP, IDENTIFIER)).doesNotThrowAnyException();
            assertThatCode(() -> limiter.recordLoginFailure(IP, "bob")).doesNotThrowAnyException();
        }

        assertThatThrownBy(() -> limiter.recordLoginFailure(IP, IDENTIFIER))
                .isInstanceOf(RateLimitExceededException.class);
        assertThatThrownBy(() -> limiter.recordLoginFailure(OTHER_IP, IDENTIFIER))
                .isInstanceOf(RateLimitExceededException.class);
    }

    @Test
    void loginRequestsAreLimitedPerIp() {
        MutableClock clock = new MutableClock(Instant.parse("2026-01-01T00:00:00Z"));
        AuthRateLimiter limiter = new AuthRateLimiter(clock);

        for (int request = 0; request < 30; request++) {
            assertThatCode(() -> limiter.checkLoginRequest(IP)).doesNotThrowAnyException();
        }
        assertThatThrownBy(() -> limiter.checkLoginRequest(IP))
                .isInstanceOfSatisfying(RateLimitExceededException.class,
                        ex -> assertThat(ex.retryAfterSeconds()).isEqualTo(900));
        assertThatCode(() -> limiter.checkLoginRequest(OTHER_IP)).doesNotThrowAnyException();

        clock.advance(Duration.ofMinutes(15));
        assertThatCode(() -> limiter.checkLoginRequest(IP)).doesNotThrowAnyException();
    }

    @Test
    void registerRequestsAreLimitedPerIpForOneHour() {
        MutableClock clock = new MutableClock(Instant.parse("2026-01-01T00:00:00Z"));
        AuthRateLimiter limiter = new AuthRateLimiter(clock);

        for (int request = 0; request < 5; request++) {
            assertThatCode(() -> limiter.checkRegisterRequest(IP)).doesNotThrowAnyException();
        }
        assertThatThrownBy(() -> limiter.checkRegisterRequest(IP))
                .isInstanceOfSatisfying(RateLimitExceededException.class,
                        ex -> assertThat(ex.retryAfterSeconds()).isEqualTo(3600));
        assertThatCode(() -> limiter.checkRegisterRequest(OTHER_IP)).doesNotThrowAnyException();

        clock.advance(Duration.ofHours(1));
        assertThatCode(() -> limiter.checkRegisterRequest(IP)).doesNotThrowAnyException();
    }

    @Test
    void storeIsBoundedAndEvictsExpiredEntries() {
        assertThat(ExpiringCounterStore.DEFAULT_MAX_ENTRIES).isEqualTo(10_000);

        MutableClock clock = new MutableClock(Instant.parse("2026-01-01T00:00:00Z"));
        AuthRateLimiter limiter = new AuthRateLimiter(clock, 2);

        limiter.checkLoginRequest("192.0.2.1");
        limiter.checkLoginRequest("192.0.2.2");
        assertThat(limiter.trackedEntries()).isEqualTo(2);

        limiter.checkLoginRequest("192.0.2.3");
        assertThat(limiter.trackedEntries()).isEqualTo(2);

        clock.advance(Duration.ofMinutes(15));
        limiter.evictExpired();
        assertThat(limiter.trackedEntries()).isZero();
    }

    private static final class MutableClock extends Clock {

        private Instant instant;

        MutableClock(Instant instant) {
            this.instant = instant;
        }

        void advance(Duration duration) {
            instant = instant.plus(duration);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return instant;
        }
    }
}
