package com.cscc.ideahub.ratelimit;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

@Configuration
@EnableScheduling
public class RateLimitConfig {

    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }
}
